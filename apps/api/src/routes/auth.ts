import { Router } from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { query, queryOne } from "../db";
import { signToken, setAuthCookie, requireAuth } from "../middleware/auth";
import { AuthUser, config } from "../config";
import { lookupByRegistrationNumber } from "../services/sheets";
import { sendPasswordResetEmail } from "../services/email";
import { authLimiter, forgotPasswordLimiter, lookupLimiter, resetPasswordLimiter } from "../middleware/rateLimit";

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESET_TTL_MS = 60 * 60 * 1000;
const GENERIC_FORGOT_MESSAGE = "If an account exists for that email, a password reset link has been sent.";

function toAuth(row: any): AuthUser {
  return {
    userId: row.UserID,
    email: row.Email,
    role: row.Role,
    fullName: row.FullName,
    isVerified: Boolean(row.IsVerified),
    department: row.Department,
  };
}

function sheetError(err: unknown) {
  console.error(err);
  return { error: "Could not retrieve university records. Try again shortly." };
}

function hashResetToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

router.get("/lookup", lookupLimiter, async (req, res) => {
  const registrationNumber = String(req.query.registrationNumber || "").trim();
  if (!registrationNumber) {
    return res.status(400).json({ error: "Registration number is required" });
  }
  try {
    const record = await lookupByRegistrationNumber(registrationNumber);
    if (!record) return res.status(404).json({ error: "No record found for this registration number" });
    return res.json(record);
  } catch (err) {
    return res.status(502).json(sheetError(err));
  }
});

router.post("/register", authLimiter, async (req, res) => {
  try {
    const { registrationNumber, password } = req.body || {};
    if (!registrationNumber || !password) {
      return res.status(400).json({ error: "Registration number and password are required" });
    }
    if (String(password).length < 8) return res.status(400).json({ error: "Password must be at least 8 characters" });

    let record;
    try {
      record = await lookupByRegistrationNumber(String(registrationNumber).trim());
    } catch (err) {
      return res.status(502).json(sheetError(err));
    }
    if (!record) return res.status(404).json({ error: "No record found for this registration number" });
    if (!record.fullName || !record.email) {
      return res.status(400).json({ error: "University record is missing a name or email" });
    }
    if (!EMAIL_RE.test(record.email)) return res.status(400).json({ error: "University record has an invalid email address" });

    const email = record.email.toLowerCase();
    const existingEmail = await queryOne("SELECT UserID FROM Users WHERE Email = ?", [email]);
    if (existingEmail) return res.status(409).json({ error: "An account with this email already exists" });
    const existingId = await queryOne("SELECT UserID FROM Users WHERE UniversityID = ?", [record.registrationNumber]);
    if (existingId) return res.status(409).json({ error: "An account with this registration number already exists" });

    const hash = await bcrypt.hash(String(password), 12);
    const result = await query<any>(
      "INSERT INTO Users (Email, PasswordHash, Role, FullName, UniversityID, Department, IsVerified) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [email, hash, record.role, record.fullName.trim(), record.registrationNumber, record.department || null, 0]
    );

    const userId = result.insertId;
    await query("INSERT INTO Profiles (UserID, Degree) VALUES (?, ?)", [userId, record.programName || null]);
    return res.status(201).json({
      message: "Registration received. An administrator must verify your University ID before you can sign in.",
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Registration failed" });
  }
});

router.post("/forgot-password", forgotPasswordLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || "")
      .trim()
      .toLowerCase();
    if (!email || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "A valid email address is required" });
    }

    const user = await queryOne("SELECT UserID, Email, FullName FROM Users WHERE Email = ?", [email]);
    if (!user) {
      return res.json({ message: GENERIC_FORGOT_MESSAGE });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + RESET_TTL_MS);
    await query("UPDATE Users SET PasswordResetTokenHash = ?, PasswordResetExpiresAt = ? WHERE UserID = ?", [
      tokenHash,
      expiresAt,
      user.UserID,
    ]);

    const resetUrl = `${config.webOrigin.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(rawToken)}`;
    try {
      await sendPasswordResetEmail(user.Email, user.FullName || "there", resetUrl);
    } catch (err) {
      console.error(err);
      await query("UPDATE Users SET PasswordResetTokenHash = NULL, PasswordResetExpiresAt = NULL WHERE UserID = ?", [user.UserID]);
      return res.status(502).json({ error: "Could not send the reset email. Try again shortly." });
    }

    return res.json({ message: GENERIC_FORGOT_MESSAGE });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Password reset request failed" });
  }
});

router.post("/reset-password", resetPasswordLimiter, async (req, res) => {
  try {
    const token = String(req.body?.token || "").trim();
    const password = String(req.body?.password || "");
    if (!token || !password) {
      return res.status(400).json({ error: "Reset token and new password are required" });
    }
    if (password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters" });

    const tokenHash = hashResetToken(token);
    const user = await queryOne(
      "SELECT UserID FROM Users WHERE PasswordResetTokenHash = ? AND PasswordResetExpiresAt IS NOT NULL AND PasswordResetExpiresAt > NOW()",
      [tokenHash]
    );
    if (!user) {
      return res.status(400).json({ error: "This reset link is invalid or has expired" });
    }

    const hash = await bcrypt.hash(password, 12);
    await query(
      "UPDATE Users SET PasswordHash = ?, PasswordResetTokenHash = NULL, PasswordResetExpiresAt = NULL WHERE UserID = ?",
      [hash, user.UserID]
    );
    return res.json({ message: "Password updated. You can sign in with your new password." });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Password reset failed" });
  }
});

router.post("/login", authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: "Email and password are required" });
    const row = await queryOne("SELECT * FROM Users WHERE Email = ?", [String(email).toLowerCase()]);
    if (!row) return res.status(401).json({ error: "Invalid email or password" });
    const ok = await bcrypt.compare(password, row.PasswordHash);
    if (!ok) return res.status(401).json({ error: "Invalid email or password" });
    if (row.IsSuspended) return res.status(403).json({ error: "Account suspended. Contact the Alumni Office." });
    if (!row.IsVerified) return res.status(403).json({ error: "Account pending verification by an administrator" });
    const user = toAuth(row);
    const token = signToken(user);
    setAuthCookie(res, token);
    return res.json({ user, token });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Login failed" });
  }
});

router.post("/logout", (_req, res) => {
  res.clearCookie("token", { path: "/" });
  return res.json({ message: "Signed out" });
});

router.get("/me", requireAuth(), async (req, res) => {
  const row = await queryOne("SELECT UserID, Email, Role, FullName, UniversityID, Department, IsVerified, IsSuspended, CreatedAt FROM Users WHERE UserID = ?", [
    req.user!.userId,
  ]);
  if (!row) return res.status(401).json({ error: "Session expired" });
  const profile = await queryOne("SELECT * FROM Profiles WHERE UserID = ?", [req.user!.userId]);
  return res.json({ user: { ...toAuth(row), universityId: row.UniversityID }, profile });
});

export default router;
