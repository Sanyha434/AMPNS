import { Router } from "express";
import PDFDocument from "pdfkit";
import { query } from "../db";
import { requireAuth } from "../middleware/auth";
import {
  canonicalDepartmentIn,
  formatDepartmentIn,
  loadDepartments,
  type Department,
} from "../lib/departments";

const router = Router();
const gate = requireAuth(["admin", "viewer"]);

function csvEscape(v: unknown) {
  const s = v == null ? "" : String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function toCsv(headers: string[], rows: Record<string, unknown>[]) {
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map((h) => csvEscape(row[h])).join(","));
  }
  return lines.join("\n");
}

function codedDept(catalog: Department[], rows: any[]) {
  return rows.map((r) => (r.Department != null ? { ...r, Department: formatDepartmentIn(catalog, r.Department) } : r));
}

async function employment(catalog: Department[], department?: string, from?: string, to?: string) {
  let sql = `
    SELECT u.FullName, u.Email, u.Department, p.Company, p.JobTitle, p.Industry, p.GradYear, p.Location
    FROM Users u JOIN Profiles p ON p.UserID = u.UserID
    WHERE u.Role = 'alumni' AND u.IsVerified = 1
  `;
  const params: unknown[] = [];
  if (department) {
    sql += " AND u.Department = ?";
    params.push(canonicalDepartmentIn(catalog, department) || department);
  }
  if (from) {
    sql += " AND p.GradYear >= ?";
    params.push(Number(from));
  }
  if (to) {
    sql += " AND p.GradYear <= ?";
    params.push(Number(to));
  }
  sql += " ORDER BY u.Department, p.GradYear DESC, u.FullName";
  return query(sql, params);
}

async function mentorship(catalog: Department[], department?: string) {
  let sql = `
    SELECT m.MentorshipID, m.Status, m.RequestedAt, m.AcceptedAt, m.CompletedAt,
           a.FullName AS Mentor, s.FullName AS Student, a.Department AS Department
    FROM Mentorships m
    JOIN Users a ON a.UserID = m.AlumnusUserID
    JOIN Users s ON s.UserID = m.StudentUserID
    WHERE 1=1
  `;
  const params: unknown[] = [];
  if (department) {
    sql += " AND a.Department = ?";
    params.push(canonicalDepartmentIn(catalog, department) || department);
  }
  sql += " ORDER BY m.RequestedAt DESC";
  return query(sql, params);
}

async function events(catalog: Department[], department?: string) {
  let sql = `
    SELECT e.EventID, e.Title, e.EventDate, e.Department, e.Capacity, e.VenueDetails,
      SUM(CASE WHEN ep.RSVPStatus = 'going' THEN 1 ELSE 0 END) AS GoingCount
    FROM Events e
    LEFT JOIN Event_Participants ep ON ep.EventID = e.EventID
    WHERE 1=1
  `;
  const params: unknown[] = [];
  if (department) {
    sql += " AND (e.Department = ? OR e.Department IS NULL)";
    params.push(canonicalDepartmentIn(catalog, department) || department);
  }
  sql += " GROUP BY e.EventID ORDER BY e.EventDate DESC";
  return query(sql, params);
}

router.get("/employment", gate, async (req, res) => {
  const catalog = await loadDepartments(true);
  const rows = codedDept(catalog, await employment(catalog, req.query.department as string, req.query.from as string, req.query.to as string));
  const byIndustry: Record<string, number> = {};
  for (const r of rows as any[]) {
    const k = r.Industry || "Unspecified";
    byIndustry[k] = (byIndustry[k] || 0) + 1;
  }
  res.json({ rows, summary: { total: (rows as any[]).length, byIndustry } });
});

router.get("/mentorship", gate, async (req, res) => {
  const catalog = await loadDepartments(true);
  const rows = codedDept(catalog, await mentorship(catalog, req.query.department as string));
  const byStatus: Record<string, number> = {};
  const byDept: Record<string, number> = {};
  for (const r of rows as any[]) {
    byStatus[r.Status] = (byStatus[r.Status] || 0) + 1;
    const d = r.Department || "Unspecified";
    byDept[d] = (byDept[d] || 0) + 1;
  }
  res.json({ rows, summary: { total: (rows as any[]).length, byStatus, byDept } });
});

router.get("/events", gate, async (req, res) => {
  const catalog = await loadDepartments(true);
  const rows = codedDept(catalog, await events(catalog, req.query.department as string));
  res.json({ rows, summary: { total: (rows as any[]).length } });
});

router.get("/:type/export", gate, async (req, res) => {
  const type = req.params.type;
  const format = String(req.query.format || "csv");
  const department = req.query.department as string | undefined;
  const catalog = await loadDepartments(true);
  let rows: any[] = [];
  let headers: string[] = [];
  let title = "";
  if (type === "employment") {
    rows = codedDept(catalog, await employment(catalog, department, req.query.from as string, req.query.to as string));
    headers = ["FullName", "Email", "Department", "Company", "JobTitle", "Industry", "GradYear", "Location"];
    title = "Alumni Employment Report";
  } else if (type === "mentorship") {
    rows = codedDept(catalog, await mentorship(catalog, department));
    headers = ["MentorshipID", "Mentor", "Student", "Department", "Status", "RequestedAt", "AcceptedAt", "CompletedAt"];
    title = "Mentorship Programme Report";
  } else if (type === "events") {
    rows = codedDept(catalog, await events(catalog, department));
    headers = ["EventID", "Title", "EventDate", "Department", "Capacity", "GoingCount", "VenueDetails"];
    title = "Event Participation Report";
  } else {
    return res.status(400).json({ error: "Unknown report type" });
  }

  if (format === "csv") {
    const csv = toCsv(headers, rows);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="${type}-report.csv"`);
    return res.send(csv);
  }

  const doc = new PDFDocument({ margin: 50 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${type}-report.pdf"`);
  doc.pipe(res);
  doc.fontSize(16).text(title, { underline: true });
  doc.moveDown();
  doc.fontSize(10);
  for (const row of rows.slice(0, 80)) {
    doc.text(headers.map((h) => `${h}: ${row[h] ?? ""}`).join(" | "));
    doc.moveDown(0.4);
  }
  if (rows.length > 80) doc.text(`…and ${rows.length - 80} more rows`);
  doc.end();
});

export default router;
