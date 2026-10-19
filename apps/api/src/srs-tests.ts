/**
 * Lightweight SRS acceptance checks (TC-* IDs from the AMS SRS).
 * Requires a running API + seeded database.
 */
const API = process.env.API_URL || "http://localhost:4000";

type Result = { id: string; ok: boolean; detail: string };

async function req(path: string, opts: RequestInit & { token?: string } = {}) {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(opts.headers as any) };
  if (opts.token) headers.Cookie = `token=${opts.token}`;
  const res = await fetch(`${API}${path}`, { ...opts, headers });
  const text = await res.text();
  let body: any = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { res, body };
}

async function login(email: string, password = "Password123!") {
  const { res, body } = await req("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  return { status: res.status, token: body?.token as string | undefined, body };
}

async function run() {
  const results: Result[] = [];
  const check = (id: string, ok: boolean, detail: string) => results.push({ id, ok, detail });

  const alumni = await login("alumni@usp.edu.pk");
  const admin = await login("admin@usp.edu.pk");
  check("TC-AUTH-01", alumni.status === 200 && Boolean(alumni.token), `status=${alumni.status}`);

  const bad = await login("alumni@usp.edu.pk", "wrong-password");
  check("TC-AUTH-02", bad.status === 401, `status=${bad.status}`);

  const student = await login("student@usp.edu.pk");
  const forbid = await req("/api/admin/users", { token: student.token });
  check("TC-AUTH-03", forbid.res.status === 403, `status=${forbid.res.status}`);

  const adminUsers = await req("/api/admin/users?status=all", { token: admin.token });
  check("TC-AUTH-04", adminUsers.res.status === 200 && Array.isArray(adminUsers.body?.users), `status=${adminUsers.res.status}`);
  const studentForbidRole = await req("/api/admin/users/1/role", {
    method: "PATCH",
    token: student.token,
    body: JSON.stringify({ role: "alumni" }),
  });
  check("TC-RBAC-01", studentForbidRole.res.status === 403, `status=${studentForbidRole.res.status}`);

  const prof = await req("/api/profiles/me", {
    method: "PUT",
    token: alumni.token,
    body: JSON.stringify({
      phone: "0300-1112233",
      location: "Lahore",
      company: "Systems Limited",
      jobTitle: "Senior Software Engineer",
      industry: "Software",
      gradYear: 2018,
      degree: "BS Computer Science",
      bio: "Mentor and referrer for USP CS students.",
      linkedInURL: "https://linkedin.com/in/ayesha-khan",
      skills: ["React", "Node.js", "SQL"],
      hideContact: true,
      mentorBadge: true,
    }),
  });
  check("TC-PROF-01", prof.res.status === 200 && prof.body?.profile, `status=${prof.res.status}`);

  const otherStudent = await req(`/api/profiles/${alumni.body.user.userId}`, { token: student.token });
  const hidden = Boolean(otherStudent.body?.profile?.contactHidden) || otherStudent.body?.profile?.Phone == null;
  check("TC-PROF-02", otherStudent.res.status === 200 && hidden, `hidden=${hidden}`);

  const job = await req("/api/jobs", {
    method: "POST",
    token: alumni.token,
    body: JSON.stringify({
      title: "SRS Test Engineer",
      company: "Systems Limited",
      description: "Automated listing created by the SRS test runner.",
      requirements: "CS student",
      location: "Lahore",
      deadline: new Date(Date.now() + 86400000 * 14).toISOString().slice(0, 10),
      recommendToDepartment: true,
    }),
  });
  check("TC-JOB-01", job.res.status === 201, `status=${job.res.status}`);

  const notifs = await req("/api/notifications", { token: student.token });
  const rec = (notifs.body?.notifications || []).some((n: any) => /Recommended|SRS Test/i.test(n.Title) || n.Type === "job");
  check("TC-JOB-02", notifs.res.status === 200 && rec, `matched=${rec}`);

  const ev = await req("/api/events", {
    method: "POST",
    token: admin.token,
    body: JSON.stringify({
      title: "SRS Calendar Check",
      description: "Created by automated tests",
      eventDate: new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 19).replace("T", " "),
      department: "CS",
      capacity: 80,
      venueDetails: "CS Auditorium",
    }),
  });
  check("TC-EVT-01", ev.res.status === 201, `status=${ev.res.status}`);

  const rsvp = await req(`/api/events/${ev.body?.event?.EventID}/rsvp`, { method: "POST", token: student.token });
  check("TC-EVT-02", rsvp.res.status === 200, `status=${rsvp.res.status}`);

  const ment = await req("/api/mentorships", {
    method: "POST",
    token: student.token,
    body: JSON.stringify({
      alumnusUserId: alumni.body.user.userId,
      personalStatement: "Automated SRS test: I would like guidance on software engineering interviews and referrals.",
    }),
  });
  const mentOk = ment.res.status === 201 || (ment.res.status === 409 && /already/i.test(ment.body?.error || ""));
  check("TC-MENT-01", mentOk, `status=${ment.res.status}`);

  let mentorshipId = ment.body?.mentorship?.MentorshipID;
  if (!mentorshipId) {
    const list = await req("/api/mentorships", { token: alumni.token });
    mentorshipId = (list.body?.mentorships || []).find((m: any) => m.Status === "pending")?.MentorshipID;
  }
  const acc = await req(`/api/mentorships/${mentorshipId}`, {
    method: "PATCH",
    token: alumni.token,
    body: JSON.stringify({ action: "accept" }),
  });
  const accepted = acc.res.status === 200 && acc.body?.mentorship?.Status === "active";
  const alreadyActive = acc.res.status === 400;
  check("TC-MENT-02", accepted || alreadyActive, `status=${acc.res.status} state=${acc.body?.mentorship?.Status || acc.body?.error}`);

  const dash = await req("/api/dashboard", { token: alumni.token });
  check("TC-RPT-01", dash.res.status === 200 && typeof dash.body?.totals?.alumni === "number", `alumni=${dash.body?.totals?.alumni}`);

  const failed = results.filter((r) => !r.ok);
  for (const r of results) {
    console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.id}  ${r.detail}`);
  }
  console.log(failed.length ? `${failed.length} failed` : "All SRS test cases passed");
  process.exit(failed.length ? 1 : 0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
