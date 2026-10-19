import { Router } from "express";
import { query, queryOne } from "../db";
import { requireAuth } from "../middleware/auth";
import { formatDepartmentIn, loadDepartments } from "../lib/departments";

const router = Router();

router.get("/", requireAuth(), async (req, res) => {
  const role = req.user!.role;
  const userId = req.user!.userId;
  const alumni = await queryOne("SELECT COUNT(*) AS c FROM Users WHERE Role='alumni' AND IsVerified=1");
  const students = await queryOne("SELECT COUNT(*) AS c FROM Users WHERE Role='student' AND IsVerified=1");
  const pending = await queryOne("SELECT COUNT(*) AS c FROM Users WHERE IsVerified=0 AND IsSuspended=0");
  const activeMentorships = await queryOne("SELECT COUNT(*) AS c FROM Mentorships WHERE Status='active'");
  const pendingMentorships = await queryOne("SELECT COUNT(*) AS c FROM Mentorships WHERE Status='pending'");
  const jobs = await queryOne("SELECT COUNT(*) AS c FROM Jobs WHERE IsActive=1");
  const events = await queryOne("SELECT COUNT(*) AS c FROM Events WHERE EventDate >= NOW()");
  const byDept = await query(
    `SELECT Department, COUNT(*) AS c FROM Users WHERE Role='alumni' AND IsVerified=1 AND Department IS NOT NULL GROUP BY Department ORDER BY c DESC`
  );
  const mentorshipByStatus = await query(`SELECT Status, COUNT(*) AS c FROM Mentorships GROUP BY Status`);
  const catalog = await loadDepartments(true);

  let mine: Record<string, unknown> = {};
  if (role === "student") {
    mine.applications = (await queryOne("SELECT COUNT(*) AS c FROM Job_Applications WHERE StudentUserID=?", [userId]))?.c || 0;
    mine.mentorships = (await queryOne("SELECT COUNT(*) AS c FROM Mentorships WHERE StudentUserID=?", [userId]))?.c || 0;
    mine.rsvps = (await queryOne("SELECT COUNT(*) AS c FROM Event_Participants WHERE UserID=? AND RSVPStatus='going'", [userId]))?.c || 0;
    mine.profile = await queryOne("SELECT Completeness, Degree, GradYear, Location FROM Profiles WHERE UserID=?", [userId]);
  }
  if (role === "alumni") {
    mine.jobsPosted = (await queryOne("SELECT COUNT(*) AS c FROM Jobs WHERE PostedByUserID=?", [userId]))?.c || 0;
    mine.mentorships = (await queryOne("SELECT COUNT(*) AS c FROM Mentorships WHERE AlumnusUserID=?", [userId]))?.c || 0;
    mine.pendingMentorships =
      (await queryOne("SELECT COUNT(*) AS c FROM Mentorships WHERE AlumnusUserID=? AND Status='pending'", [userId]))?.c || 0;
    mine.profile = await queryOne(
      "SELECT Completeness, MentorBadge, Company, JobTitle, Industry, GradYear, Location FROM Profiles WHERE UserID=?",
      [userId]
    );
  }

  res.json({
    totals: {
      alumni: alumni?.c || 0,
      students: students?.c || 0,
      pending: pending?.c || 0,
      activeMentorships: activeMentorships?.c || 0,
      pendingMentorships: pendingMentorships?.c || 0,
      openJobs: jobs?.c || 0,
      upcomingEvents: events?.c || 0,
    },
    byDept: (byDept as any[]).map((d) => ({ ...d, Department: formatDepartmentIn(catalog, d.Department) })),
    mentorshipByStatus,
    mine,
  });
});

export default router;
