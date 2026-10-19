import { Router } from "express";
import { query, queryOne } from "../db";
import { requireAuth } from "../middleware/auth";
import { notify } from "../lib/helpers";
import { canonicalDepartment } from "../lib/departments";
import { isValidLinkedInJobUrl, normalizeLinkedInJobUrl } from "../lib/linkedin";

const router = Router();

router.get("/", requireAuth(), async (req, res) => {
  const { q, department, mine } = req.query as Record<string, string>;
  let sql = `
    SELECT j.*, u.FullName AS PostedByName, u.Department AS PosterDepartment,
      (SELECT COUNT(*) FROM Job_Applications a WHERE a.JobID = j.JobID) AS ApplicationCount
    FROM Jobs j
    JOIN Users u ON u.UserID = j.PostedByUserID
    WHERE 1=1
  `;
  const params: unknown[] = [];
  if (req.user!.role !== "admin") {
    sql += " AND (j.IsActive = 1 OR j.PostedByUserID = ?)";
    params.push(req.user!.userId);
  }
  if (mine === "1") {
    sql += " AND j.PostedByUserID = ?";
    params.push(req.user!.userId);
  }
  if (department) {
    sql += " AND j.Department = ?";
    params.push((await canonicalDepartment(department)) || department);
  }
  if (q) {
    sql += " AND (j.Title LIKE ? OR j.Company LIKE ? OR j.Description LIKE ?)";
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  sql += " ORDER BY j.CreatedAt DESC";
  const jobs = await query(sql, params);
  res.json({ jobs });
});

router.post("/", requireAuth(["alumni", "admin"]), async (req, res) => {
  const { title, company, description, requirements, location, deadline, recommendToDepartment, linkedInJobUrl } = req.body || {};
  if (!title || !company || !description) {
    return res.status(400).json({ error: "Title, company and description are required" });
  }
  const linkedIn = normalizeLinkedInJobUrl(linkedInJobUrl);
  if (!linkedIn) {
    return res.status(400).json({ error: "LinkedIn job link is required" });
  }
  if (!isValidLinkedInJobUrl(linkedIn)) {
    return res.status(400).json({
      error: "Enter a valid LinkedIn job URL (https://www.linkedin.com/jobs/…), not a company page or other site",
    });
  }
  if (deadline && new Date(deadline) < new Date(new Date().toDateString())) {
    return res.status(400).json({ error: "Deadline cannot be in the past" });
  }
  const dept = (await canonicalDepartment(req.user!.department)) || req.user!.department;
  const result = await query<any>(
    `INSERT INTO Jobs (PostedByUserID, Title, Company, Description, Requirements, Location, Deadline, RecommendToDepartment, Department, LinkedInJobUrl)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user!.userId,
      title,
      company,
      description,
      requirements || null,
      location || null,
      deadline || null,
      recommendToDepartment ? 1 : 0,
      dept,
      linkedIn,
    ]
  );

  if (recommendToDepartment && dept) {
    const students = await query("SELECT UserID FROM Users WHERE Role = 'student' AND IsVerified = 1 AND Department = ?", [dept]);
    for (const s of students as any[]) {
      await notify(
        s.UserID,
        "job",
        `Recommended: ${title} at ${company}`,
        `${req.user!.fullName} recommended this role to ${dept} students.`,
        { jobId: result.insertId }
      );
    }
  }
  const job = await queryOne("SELECT * FROM Jobs WHERE JobID = ?", [result.insertId]);
  res.status(201).json({ job });
});

router.get("/applications/me", requireAuth(["student"]), async (req, res) => {
  const rows = await query(
    `SELECT a.*, j.Title, j.Company, j.Deadline, j.Location
     FROM Job_Applications a JOIN Jobs j ON j.JobID = a.JobID
     WHERE a.StudentUserID = ? ORDER BY a.AppliedAt DESC`,
    [req.user!.userId]
  );
  res.json({ applications: rows });
});

router.get("/applications/inbox", requireAuth(["alumni", "admin"]), async (req, res) => {
  let sql = `
    SELECT a.*, j.Title, j.Company, j.JobID, u.FullName, u.Email, u.Department
    FROM Job_Applications a
    JOIN Jobs j ON j.JobID = a.JobID
    JOIN Users u ON u.UserID = a.StudentUserID
    WHERE 1=1
  `;
  const params: unknown[] = [];
  if (req.user!.role === "alumni") {
    sql += " AND j.PostedByUserID = ?";
    params.push(req.user!.userId);
  }
  sql += " ORDER BY a.AppliedAt DESC";
  const applications = await query(sql, params);
  res.json({ applications });
});

router.get("/:id/linkedin", requireAuth(), async (req, res) => {
  const id = Number(req.params.id);
  const job = await queryOne("SELECT JobID, LinkedInJobUrl FROM Jobs WHERE JobID = ?", [id]);
  if (!job) return res.status(404).json({ error: "Job not found" });
  const url = normalizeLinkedInJobUrl(job.LinkedInJobUrl);
  if (!url || !isValidLinkedInJobUrl(url)) {
    return res.status(400).json({ error: "This listing does not have a valid LinkedIn job link" });
  }
  return res.redirect(302, url);
});

router.get("/:id", requireAuth(), async (req, res) => {
  const id = Number(req.params.id);
  const job = await queryOne(
    `SELECT j.*, u.FullName AS PostedByName FROM Jobs j JOIN Users u ON u.UserID = j.PostedByUserID WHERE j.JobID = ?`,
    [id]
  );
  if (!job) return res.status(404).json({ error: "Job not found" });
  let applications: any[] = [];
  if (req.user!.role === "admin" || req.user!.userId === job.PostedByUserID) {
    applications = await query(
      `SELECT a.*, u.FullName, u.Email, u.Department
       FROM Job_Applications a JOIN Users u ON u.UserID = a.StudentUserID
       WHERE a.JobID = ? ORDER BY a.AppliedAt DESC`,
      [id]
    );
  }
  const mine = await queryOne("SELECT * FROM Job_Applications WHERE JobID = ? AND StudentUserID = ?", [id, req.user!.userId]);
  res.json({ job, applications, myApplication: mine });
});

router.post("/:id/apply", requireAuth(["student"]), async (req, res) => {
  const id = Number(req.params.id);
  const job = await queryOne("SELECT * FROM Jobs WHERE JobID = ? AND IsActive = 1", [id]);
  if (!job) return res.status(404).json({ error: "Job not found or closed" });
  if (job.Deadline && new Date(job.Deadline) < new Date(new Date().toDateString())) {
    return res.status(400).json({ error: "This listing has closed" });
  }
  const existing = await queryOne("SELECT ApplicationID FROM Job_Applications WHERE JobID = ? AND StudentUserID = ?", [id, req.user!.userId]);
  if (existing) return res.status(409).json({ error: "You have already applied for this role" });
  const coverNote = req.body?.coverNote || null;
  await query("INSERT INTO Job_Applications (JobID, StudentUserID, CoverNote) VALUES (?, ?, ?)", [id, req.user!.userId, coverNote]);
  await notify(job.PostedByUserID, "application", "New job application", `${req.user!.fullName} applied for ${job.Title}.`, { jobId: id });
  res.status(201).json({ message: "Application submitted" });
});

router.patch("/applications/:id", requireAuth(["alumni", "admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  const allowed = ["applied", "reviewing", "referred", "rejected"];
  if (!allowed.includes(status)) return res.status(400).json({ error: "Invalid status" });
  const app = await queryOne(
    `SELECT a.*, j.PostedByUserID, j.Title FROM Job_Applications a JOIN Jobs j ON j.JobID = a.JobID WHERE a.ApplicationID = ?`,
    [id]
  );
  if (!app) return res.status(404).json({ error: "Application not found" });
  if (req.user!.role !== "admin" && app.PostedByUserID !== req.user!.userId) {
    return res.status(403).json({ error: "Forbidden" });
  }
  await query("UPDATE Job_Applications SET Status = ? WHERE ApplicationID = ?", [status, id]);
  await notify(app.StudentUserID, "application", "Application update", `Your application for ${app.Title} is now ${status}.`, { applicationId: id });
  res.json({ message: "Status updated" });
});

export default router;
