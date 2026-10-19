import { Router } from "express";
import { query, queryOne } from "../db";
import { requireAuth } from "../middleware/auth";
import { canonicalDepartment } from "../lib/departments";
import { calcCompleteness, isBatchMate } from "../lib/helpers";

const router = Router();

async function loadEmployment(profileId: number) {
  return query(
    "SELECT * FROM Employment_History WHERE ProfileID = ? ORDER BY IsCurrent DESC, StartYear DESC, EmploymentID DESC",
    [profileId]
  );
}

async function saveEmployment(profileId: number, rows: any[]) {
  await query("DELETE FROM Employment_History WHERE ProfileID = ?", [profileId]);
  let current: any = null;
  for (const row of rows) {
    const company = String(row.company || row.Company || "").trim();
    const jobTitle = String(row.jobTitle || row.JobTitle || "").trim();
    if (!company || !jobTitle) continue;
    const isCurrent = row.isCurrent || row.IsCurrent ? 1 : 0;
    await query(
      "INSERT INTO Employment_History (ProfileID, Company, JobTitle, StartYear, EndYear, IsCurrent) VALUES (?, ?, ?, ?, ?, ?)",
      [profileId, company, jobTitle, row.startYear || row.StartYear || null, row.endYear || row.EndYear || null, isCurrent]
    );
    if (isCurrent || !current) current = { company, jobTitle };
  }
  return current;
}

router.get("/skills", requireAuth(), async (_req, res) => {
  const skills = await query("SELECT * FROM Skills ORDER BY SkillName");
  res.json({ skills });
});

router.get("/me", requireAuth(["alumni", "student", "admin"]), async (req, res) => {
  const profile = await queryOne("SELECT * FROM Profiles WHERE UserID = ?", [req.user!.userId]);
  if (!profile) return res.json({ profile: null, skills: [], employment: [] });
  const skills = await query(
    `SELECT s.SkillID, s.SkillName FROM Profile_Skills ps JOIN Skills s ON s.SkillID = ps.SkillID WHERE ps.ProfileID = ?`,
    [profile.ProfileID]
  );
  const employment = await loadEmployment(profile.ProfileID);
  res.json({ profile, skills, employment });
});

router.put("/me", requireAuth(["alumni", "student", "admin"]), async (req, res) => {
  const body = req.body || {};
  let profile = await queryOne("SELECT * FROM Profiles WHERE UserID = ?", [req.user!.userId]);
  if (!profile) {
    await query("INSERT INTO Profiles (UserID) VALUES (?)", [req.user!.userId]);
    profile = await queryOne("SELECT * FROM Profiles WHERE UserID = ?", [req.user!.userId]);
  }

  let company = body.company ?? profile.Company;
  let jobTitle = body.jobTitle ?? profile.JobTitle;
  if (Array.isArray(body.employment)) {
    const current = await saveEmployment(profile.ProfileID, body.employment);
    if (current) {
      company = current.company;
      jobTitle = current.jobTitle;
    }
  }

  const fields = {
    Phone: body.phone ?? profile.Phone,
    Company: company,
    JobTitle: jobTitle,
    GradYear: body.gradYear ?? profile.GradYear,
    Industry: body.industry ?? profile.Industry,
    Degree: body.degree ?? profile.Degree,
    Bio: body.bio ?? profile.Bio,
    LinkedInURL: body.linkedInURL ?? profile.LinkedInURL,
    Location: body.location ?? profile.Location,
    MentorBadge:
      req.user!.role !== "alumni"
        ? 0
        : body.mentorBadge === undefined
          ? profile.MentorBadge
          : body.mentorBadge
            ? 1
            : 0,
    HideContact: body.hideContact === undefined ? profile.HideContact : body.hideContact ? 1 : 0,
    HideFromNonBatch: body.hideFromNonBatch === undefined ? profile.HideFromNonBatch : body.hideFromNonBatch ? 1 : 0,
  };

  const skillNames: string[] = Array.isArray(body.skills) ? body.skills.map((s: string) => String(s).trim()).filter(Boolean) : [];
  if (body.skills) {
    await query("DELETE FROM Profile_Skills WHERE ProfileID = ?", [profile.ProfileID]);
    for (const name of skillNames) {
      await query("INSERT IGNORE INTO Skills (SkillName) VALUES (?)", [name]);
      const skill = await queryOne("SELECT SkillID FROM Skills WHERE SkillName = ?", [name]);
      if (skill) await query("INSERT IGNORE INTO Profile_Skills (ProfileID, SkillID) VALUES (?, ?)", [profile.ProfileID, skill.SkillID]);
    }
  }

  const skillCountRow = await queryOne("SELECT COUNT(*) AS c FROM Profile_Skills WHERE ProfileID = ?", [profile.ProfileID]);
  const completeness = calcCompleteness({
    phone: fields.Phone,
    location: fields.Location,
    company: fields.Company,
    jobTitle: fields.JobTitle,
    industry: fields.Industry,
    gradYear: fields.GradYear,
    degree: fields.Degree,
    bio: fields.Bio,
    linkedInURL: fields.LinkedInURL,
    skillCount: skillCountRow.c,
  });

  await query(
    `UPDATE Profiles SET Phone=?, Company=?, JobTitle=?, GradYear=?, Industry=?, Degree=?, Bio=?, LinkedInURL=?, Location=?, MentorBadge=?, HideContact=?, HideFromNonBatch=?, Completeness=? WHERE ProfileID=?`,
    [
      fields.Phone,
      fields.Company,
      fields.JobTitle,
      fields.GradYear,
      fields.Industry,
      fields.Degree,
      fields.Bio,
      fields.LinkedInURL,
      fields.Location,
      fields.MentorBadge,
      fields.HideContact,
      fields.HideFromNonBatch,
      completeness,
      profile.ProfileID,
    ]
  );

  if (body.department) {
    await query("UPDATE Users SET Department = ? WHERE UserID = ?", [(await canonicalDepartment(body.department)) || body.department, req.user!.userId]);
  }
  if (body.fullName) {
    await query("UPDATE Users SET FullName = ? WHERE UserID = ?", [body.fullName, req.user!.userId]);
  }

  const updated = await queryOne("SELECT * FROM Profiles WHERE ProfileID = ?", [profile.ProfileID]);
  const skills = await query(
    `SELECT s.SkillID, s.SkillName FROM Profile_Skills ps JOIN Skills s ON s.SkillID = ps.SkillID WHERE ps.ProfileID = ?`,
    [profile.ProfileID]
  );
  const employment = await loadEmployment(profile.ProfileID);
  res.json({ profile: updated, skills, employment });
});

router.get("/", requireAuth(["student", "admin", "alumni", "viewer"]), async (req, res) => {
  const { department, industry, q, mentor } = req.query as Record<string, string>;
  let sql = `
    SELECT u.UserID, u.FullName, u.Email, u.Department, u.Role,
           p.Company, p.JobTitle, p.GradYear, p.Industry, p.Degree, p.Location, p.MentorBadge, p.Bio, p.Completeness
    FROM Users u
    JOIN Profiles p ON p.UserID = u.UserID
    WHERE u.Role = 'alumni' AND u.IsVerified = 1 AND u.IsSuspended = 0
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
  if (mentor === "1") {
    sql += " AND p.MentorBadge = 1";
  }
  if (q) {
    sql += " AND (u.FullName LIKE ? OR p.Company LIKE ? OR p.JobTitle LIKE ?)";
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  sql += " ORDER BY p.MentorBadge DESC, p.Completeness DESC, u.FullName";
  const alumni = await query(sql, params);
  res.json({ alumni });
});

router.get("/:id", requireAuth(), async (req, res) => {
  const id = Number(req.params.id);
  const row = await queryOne(
    `SELECT u.UserID, u.FullName, u.Email, u.Department, u.Role, u.UniversityID,
            p.* FROM Users u JOIN Profiles p ON p.UserID = u.UserID WHERE u.UserID = ?`,
    [id]
  );
  if (!row) return res.status(404).json({ error: "Profile not found" });
  const skills = await query(
    `SELECT s.SkillID, s.SkillName FROM Profile_Skills ps JOIN Skills s ON s.SkillID = ps.SkillID WHERE ps.ProfileID = ?`,
    [row.ProfileID]
  );
  const employment = await loadEmployment(row.ProfileID);

  const viewer = req.user!;
  const viewerProfile = await queryOne("SELECT GradYear FROM Profiles WHERE UserID = ?", [viewer.userId]);
  const batch = isBatchMate(
    { department: viewer.department, gradYear: viewerProfile?.GradYear },
    { department: row.Department, gradYear: row.GradYear }
  );
  const privileged = viewer.role === "admin" || viewer.userId === row.UserID;
  const hideContact =
    !privileged && Boolean(row.HideContact || row.HideFromNonBatch) && !batch;

  const profile = {
    ...row,
    Email: hideContact ? null : row.Email,
    Phone: hideContact ? null : row.Phone,
    LinkedInURL: hideContact ? null : row.LinkedInURL,
    contactHidden: hideContact,
  };
  res.json({ profile, skills, employment });
});

export default router;
