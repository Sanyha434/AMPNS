import { Router } from "express";
import { query, queryOne } from "../db";
import { requireAuth } from "../middleware/auth";
import { notify } from "../lib/helpers";
import { canonicalDepartment } from "../lib/departments";

const router = Router();

router.get("/directory", requireAuth(["student", "alumni", "admin"]), async (req, res) => {
  const { department, industry, gradYear } = req.query as Record<string, string>;
  let sql = `
    SELECT u.UserID, u.FullName, u.Department, p.Company, p.JobTitle, p.GradYear, p.Industry, p.Location, p.Bio, p.Completeness,
      (SELECT COUNT(*) FROM Mentorships m WHERE m.AlumnusUserID = u.UserID AND m.Status IN ('pending','active')) AS ActiveLoad
    FROM Users u
    JOIN Profiles p ON p.UserID = u.UserID
    WHERE u.Role = 'alumni' AND u.IsVerified = 1 AND u.IsSuspended = 0 AND p.MentorBadge = 1
  `;
  const params: unknown[] = [];
  if (department) {
    sql += " AND u.Department = ?";
    params.push((await canonicalDepartment(department)) || department);
  }
  if (industry) {
    sql += " AND p.Industry = ?";
    params.push(industry);
  }
  if (gradYear) {
    sql += " AND p.GradYear = ?";
    params.push(Number(gradYear));
  }
  sql += " ORDER BY u.FullName";
  const mentors = await query(sql, params);
  res.json({ mentors });
});

router.get("/", requireAuth(["student", "alumni", "admin"]), async (req, res) => {
  const user = req.user!;
  const includeStudentEmail = user.role === "alumni" || user.role === "admin";
  const emailCol = includeStudentEmail ? "s.Email AS StudentEmail" : "NULL AS StudentEmail";
  let sql = `
    SELECT m.*, a.FullName AS AlumniName, s.FullName AS StudentName,
           a.Department AS AlumniDepartment, s.Department AS StudentDepartment, ${emailCol}
    FROM Mentorships m
    JOIN Users a ON a.UserID = m.AlumnusUserID
    JOIN Users s ON s.UserID = m.StudentUserID
    WHERE 1=1
  `;
  const params: unknown[] = [];
  if (user.role === "student") {
    sql += " AND m.StudentUserID = ?";
    params.push(user.userId);
  } else if (user.role === "alumni") {
    sql += " AND m.AlumnusUserID = ?";
    params.push(user.userId);
  }
  sql += " ORDER BY m.RequestedAt DESC";
  const mentorships = await query(sql, params);
  res.json({ mentorships });
});

router.post("/", requireAuth(["student"]), async (req, res) => {
  const { alumnusUserId, personalStatement } = req.body || {};
  const statement = String(personalStatement || "").trim();
  if (!alumnusUserId || !statement || statement.length < 5) {
    return res.status(400).json({ error: "Select a mentor and write a short personal statement (at least 5 characters)" });
  }
  if (statement.length > 200) {
    return res.status(400).json({ error: "Personal statement must be at most 200 characters" });
  }
  const alumni = await queryOne(
    `SELECT u.UserID, u.FullName, p.MentorBadge FROM Users u JOIN Profiles p ON p.UserID = u.UserID
     WHERE u.UserID = ? AND u.Role = 'alumni' AND u.IsVerified = 1`,
    [alumnusUserId]
  );
  if (!alumni) return res.status(404).json({ error: "Alumni not found" });
  if (!alumni.MentorBadge) return res.status(400).json({ error: "This alumnus is not open to mentorship" });

  const dup = await queryOne(
    `SELECT MentorshipID, Status FROM Mentorships
     WHERE AlumnusUserID = ? AND StudentUserID = ? AND Status IN ('pending','active')`,
    [alumnusUserId, req.user!.userId]
  );
  if (dup) return res.status(409).json({ error: "You already have a pending or active request with this mentor" });

  const result = await query<any>(
    "INSERT INTO Mentorships (AlumnusUserID, StudentUserID, PersonalStatement, Status) VALUES (?, ?, ?, 'pending')",
    [alumnusUserId, req.user!.userId, statement]
  );
  await notify(
    alumnusUserId,
    "mentorship",
    "New mentorship request",
    `${req.user!.fullName} asked you to be their mentor.`,
    { mentorshipId: result.insertId }
  );
  const row = await queryOne("SELECT * FROM Mentorships WHERE MentorshipID = ?", [result.insertId]);
  res.status(201).json({ mentorship: row });
});

router.patch("/:id", requireAuth(["alumni", "student", "admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const { action, sessionNotes } = req.body || {};
  const m = await queryOne("SELECT * FROM Mentorships WHERE MentorshipID = ?", [id]);
  if (!m) return res.status(404).json({ error: "Mentorship not found" });

  const isAdmin = req.user!.role === "admin";
  const isAlumni = req.user!.userId === m.AlumnusUserID;
  const isStudent = req.user!.userId === m.StudentUserID;

  if (action === "accept") {
    if (!isAlumni && !isAdmin) return res.status(403).json({ error: "Forbidden" });
    if (m.Status !== "pending") return res.status(400).json({ error: "Only pending requests can be accepted" });
    await query("UPDATE Mentorships SET Status = 'active', AcceptedAt = NOW() WHERE MentorshipID = ?", [id]);
    await notify(
      m.StudentUserID,
      "mentorship",
      "Mentorship accepted",
      "Your mentorship request was accepted. Your mentor will follow up by email.",
      { mentorshipId: id }
    );
  } else if (action === "suspend" || action === "decline") {
    if (!isAlumni && !isAdmin) return res.status(403).json({ error: "Forbidden" });
    if (m.Status !== "pending" && m.Status !== "active") {
      return res.status(400).json({ error: "Only pending or active requests can be suspended" });
    }
    await query("UPDATE Mentorships SET Status = 'declined' WHERE MentorshipID = ?", [id]);
    await notify(
      m.StudentUserID,
      "mentorship",
      "Mentorship suspended",
      "Your mentorship request was suspended. You can request another mentor from Find a mentor.",
      { mentorshipId: id }
    );
  } else if (action === "complete") {
    if (!isAlumni && !isStudent && !isAdmin) return res.status(403).json({ error: "Forbidden" });
    if (m.Status !== "active") return res.status(400).json({ error: "Only active mentorships can be completed" });
    await query("UPDATE Mentorships SET Status = 'completed', CompletedAt = NOW(), SessionNotes = ? WHERE MentorshipID = ?", [
      sessionNotes || m.SessionNotes,
      id,
    ]);
    await notify(m.StudentUserID, "mentorship", "Mentorship completed", "This mentorship was marked completed.", { mentorshipId: id });
    await notify(m.AlumnusUserID, "mentorship", "Mentorship completed", "This mentorship was marked completed.", { mentorshipId: id });
  } else {
    return res.status(400).json({ error: "Unknown action" });
  }
  const updated = await queryOne("SELECT * FROM Mentorships WHERE MentorshipID = ?", [id]);
  res.json({ mentorship: updated });
});

function canAccessMentorship(req: { user?: { userId: number; role: string } }, m: any) {
  const u = req.user!;
  return u.role === "admin" || u.userId === m.AlumnusUserID || u.userId === m.StudentUserID;
}

router.get("/:id/sessions", requireAuth(), async (req, res) => {
  const id = Number(req.params.id);
  const m = await queryOne("SELECT * FROM Mentorships WHERE MentorshipID = ?", [id]);
  if (!m) return res.status(404).json({ error: "Mentorship not found" });
  if (!canAccessMentorship(req, m)) return res.status(403).json({ error: "Forbidden" });
  const sessions = await query(
    `SELECT s.*, u.FullName AS CreatedByName FROM Mentorship_Sessions s
     JOIN Users u ON u.UserID = s.CreatedByUserID WHERE s.MentorshipID = ? ORDER BY s.SessionDate DESC, s.SessionID DESC`,
    [id]
  );
  res.json({ sessions });
});

router.post("/:id/sessions", requireAuth(["alumni", "student"]), async (req, res) => {
  const id = Number(req.params.id);
  const m = await queryOne("SELECT * FROM Mentorships WHERE MentorshipID = ?", [id]);
  if (!m) return res.status(404).json({ error: "Mentorship not found" });
  if (!canAccessMentorship(req, m)) return res.status(403).json({ error: "Forbidden" });
  if (m.Status !== "active") return res.status(400).json({ error: "Sessions can only be logged on an active mentorship" });
  const { sessionDate, notes } = req.body || {};
  if (!sessionDate || !notes || String(notes).trim().length < 5) {
    return res.status(400).json({ error: "Session date and notes (at least 5 characters) are required" });
  }
  const result = await query<any>(
    "INSERT INTO Mentorship_Sessions (MentorshipID, SessionDate, Notes, CreatedByUserID) VALUES (?, ?, ?, ?)",
    [id, String(sessionDate).slice(0, 10), String(notes).trim(), req.user!.userId]
  );
  const session = await queryOne("SELECT * FROM Mentorship_Sessions WHERE SessionID = ?", [result.insertId]);
  res.status(201).json({ session });
});

export default router;
