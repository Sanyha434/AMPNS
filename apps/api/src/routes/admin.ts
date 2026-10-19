import { Router } from "express";
import { query, queryOne } from "../db";
import { requireAuth } from "../middleware/auth";
import { notify } from "../lib/helpers";
import {
  invalidateDepartmentCache,
  loadDepartments,
  numericCode,
} from "../lib/departments";

const router = Router();

function normalizeCode(raw: string) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 20);
}

function normalizeName(raw: string) {
  return String(raw || "").trim().slice(0, 100);
}

router.get("/users", requireAuth(["admin"]), async (req, res) => {
  const status = String(req.query.status || "all");
  let sql = "SELECT UserID, Email, Role, FullName, UniversityID, Department, IsVerified, IsSuspended, CreatedAt FROM Users WHERE Role <> 'admin'";
  const params: unknown[] = [];
  if (status === "pending") {
    sql += " AND IsVerified = 0 AND IsSuspended = 0";
  } else if (status === "verified") {
    sql += " AND IsVerified = 1";
  } else if (status === "suspended") {
    sql += " AND IsSuspended = 1";
  }
  sql += " ORDER BY CreatedAt DESC";
  const rows = await query(sql, params);
  return res.json({ users: rows });
});

router.post("/users/:id/verify", requireAuth(["admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const user = await queryOne("SELECT * FROM Users WHERE UserID = ?", [id]);
  if (!user) return res.status(404).json({ error: "User not found" });
  await query("UPDATE Users SET IsVerified = 1, IsSuspended = 0 WHERE UserID = ?", [id]);
  if (user.Role === "alumni" || user.Role === "student") {
    const profile = await queryOne("SELECT ProfileID FROM Profiles WHERE UserID = ?", [id]);
    if (!profile) await query("INSERT INTO Profiles (UserID) VALUES (?)", [id]);
  }
  await notify(id, "account", "Account verified", "Your University ID has been verified. You can now use all AMS modules.");
  return res.json({ message: "User verified" });
});

router.post("/users/:id/suspend", requireAuth(["admin"]), async (req, res) => {
  const id = Number(req.params.id);
  await query("UPDATE Users SET IsSuspended = 1 WHERE UserID = ?", [id]);
  return res.json({ message: "User suspended" });
});

router.patch("/users/:id/role", requireAuth(["admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const role = String(req.body?.role || "").toLowerCase();
  const allowed = ["alumni", "student", "viewer"] as const;
  if (!allowed.includes(role as (typeof allowed)[number])) {
    return res.status(400).json({ error: "Role must be alumni, student, or viewer" });
  }

  const user = await queryOne("SELECT * FROM Users WHERE UserID = ?", [id]);
  if (!user) return res.status(404).json({ error: "User not found" });
  if (user.Role === "admin") {
    return res.status(403).json({ error: "Administrator roles cannot be changed here" });
  }

  await query("UPDATE Users SET Role = ? WHERE UserID = ?", [role, id]);
  if (role === "alumni" || role === "student") {
    const profile = await queryOne("SELECT ProfileID FROM Profiles WHERE UserID = ?", [id]);
    if (!profile) await query("INSERT INTO Profiles (UserID) VALUES (?)", [id]);
  }
  await notify(
    id,
    "account",
    "Role updated",
    `An administrator assigned you the ${role} role. Sign out and sign in again to open the matching portal.`
  );
  return res.json({ message: `Role updated to ${role}`, role });
});

router.post("/jobs/:id/moderate", requireAuth(["admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const { isActive } = req.body || {};
  await query("UPDATE Jobs SET IsActive = ? WHERE JobID = ?", [isActive ? 1 : 0, id]);
  return res.json({ message: "Job updated" });
});

router.get("/departments", requireAuth(["admin"]), async (_req, res) => {
  const departments = await loadDepartments(true);
  return res.json({
    departments: departments.map((d) => ({
      id: d.id,
      code: d.code,
      name: d.name,
      isActive: d.isActive !== false,
      label: `${numericCode(d)} · ${d.name}`,
    })),
  });
});

router.post("/departments", requireAuth(["admin"]), async (req, res) => {
  const code = normalizeCode(req.body?.code);
  const name = normalizeName(req.body?.name);
  if (!code || code.length < 2) return res.status(400).json({ error: "Code must be at least 2 characters (letters/digits)" });
  if (!name || name.length < 2) return res.status(400).json({ error: "Name is required" });
  const existing = await queryOne("SELECT DepartmentID FROM Departments WHERE Code = ?", [code]);
  if (existing) return res.status(409).json({ error: "A department with this code already exists" });
  const result = await query<any>("INSERT INTO Departments (Code, Name, IsActive) VALUES (?, ?, 1)", [code, name]);
  invalidateDepartmentCache();
  const row = await queryOne("SELECT DepartmentID, Code, Name, IsActive FROM Departments WHERE DepartmentID = ?", [result.insertId]);
  return res.status(201).json({
    department: {
      id: row.DepartmentID,
      code: row.Code,
      name: row.Name,
      isActive: Boolean(row.IsActive),
      label: `${numericCode({ id: row.DepartmentID, code: row.Code, name: row.Name })} · ${row.Name}`,
    },
  });
});

router.patch("/departments/:id", requireAuth(["admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const row = await queryOne("SELECT * FROM Departments WHERE DepartmentID = ?", [id]);
  if (!row) return res.status(404).json({ error: "Department not found" });

  let code = row.Code as string;
  let name = row.Name as string;
  if (req.body?.name != null) {
    name = normalizeName(req.body.name);
    if (!name || name.length < 2) return res.status(400).json({ error: "Name is required" });
  }
  if (req.body?.code != null) {
    const next = normalizeCode(req.body.code);
    if (!next || next.length < 2) return res.status(400).json({ error: "Code must be at least 2 characters (letters/digits)" });
    if (next !== row.Code) {
      const clash = await queryOne("SELECT DepartmentID FROM Departments WHERE Code = ? AND DepartmentID <> ?", [next, id]);
      if (clash) return res.status(409).json({ error: "A department with this code already exists" });
      for (const table of ["Users", "Jobs", "Events"] as const) {
        await query(`UPDATE ${table} SET Department = ? WHERE Department = ?`, [next, row.Code]);
      }
      code = next;
    }
  }
  if (req.body?.isActive != null) {
    await query("UPDATE Departments SET Code = ?, Name = ?, IsActive = ? WHERE DepartmentID = ?", [
      code,
      name,
      req.body.isActive ? 1 : 0,
      id,
    ]);
  } else {
    await query("UPDATE Departments SET Code = ?, Name = ? WHERE DepartmentID = ?", [code, name, id]);
  }
  invalidateDepartmentCache();
  const updated = await queryOne("SELECT DepartmentID, Code, Name, IsActive FROM Departments WHERE DepartmentID = ?", [id]);
  return res.json({
    department: {
      id: updated.DepartmentID,
      code: updated.Code,
      name: updated.Name,
      isActive: Boolean(updated.IsActive),
      label: `${numericCode({ id: updated.DepartmentID, code: updated.Code, name: updated.Name })} · ${updated.Name}`,
    },
  });
});

router.post("/departments/:id/delete", requireAuth(["admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const row = await queryOne("SELECT * FROM Departments WHERE DepartmentID = ?", [id]);
  if (!row) return res.status(404).json({ error: "Department not found" });
  await query("UPDATE Departments SET IsActive = 0 WHERE DepartmentID = ?", [id]);
  invalidateDepartmentCache();
  return res.json({ message: "Department deleted" });
});

router.post("/departments/:id/activate", requireAuth(["admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const row = await queryOne("SELECT * FROM Departments WHERE DepartmentID = ?", [id]);
  if (!row) return res.status(404).json({ error: "Department not found" });
  await query("UPDATE Departments SET IsActive = 1 WHERE DepartmentID = ?", [id]);
  invalidateDepartmentCache();
  return res.json({ message: "Department restored" });
});

export default router;
