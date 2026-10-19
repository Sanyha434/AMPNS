"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, PageHead } from "@/components/ui";
import { formatDepartment } from "@/lib/departments";

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <Card className="stat">
      <b>{value}</b>
      <span>{label}</span>
    </Card>
  );
}

function ActionList({ items }: { items: { href: string; label: string; hint: string }[] }) {
  return (
    <ul className="action-list">
      {items.map((item) => (
        <li key={item.href}>
          <Link className="link" href={item.href}>
            {item.label}
          </Link>
          <span className="muted tiny">{item.hint}</span>
        </li>
      ))}
    </ul>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api("/api/dashboard").then(setData).catch(() => {});
  }, []);

  if (!data || !user) return null;
  const t = data.totals;
  const mine = data.mine || {};
  const p = mine.profile || {};
  const depts = data.byDept || [];
  const maxDept = Math.max(1, ...depts.map((d: any) => d.c));
  const deptLabel = user.department ? formatDepartment(user.department) : null;

  return (
    <>
      <PageHead kicker="Overview" title={`Welcome, ${user.fullName}.`} />
      <p className="overview-sub">
        <span className="role-pill">{user.role}</span>
        {deptLabel ? <span className="muted tiny">{deptLabel}</span> : null}
      </p>

      {user.role === "alumni" && (
        <>
          <div className="grid stats stats-5">
            <Stat value={`${p.Completeness ?? 0}%`} label="Profile completeness" />
            <Stat value={p.MentorBadge ? "Yes" : "No"} label="Open to mentor" />
            <Stat value={mine.pendingMentorships || 0} label="Pending requests" />
            <Stat value={mine.jobsPosted || 0} label="Jobs posted" />
            <Stat value={mine.mentorships || 0} label="My mentorships" />
          </div>
          <div className="grid two" style={{ marginTop: 16 }}>
            <Card className="profile-snap">
              <h2>Your profile</h2>
              <dl>
                <div>
                  <dt>Role</dt>
                  <dd>{p.JobTitle || "—"}{p.Company ? ` at ${p.Company}` : ""}</dd>
                </div>
                <div>
                  <dt>Industry</dt>
                  <dd>{p.Industry || "—"}</dd>
                </div>
                <div>
                  <dt>Class of</dt>
                  <dd>{p.GradYear || "—"}</dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{p.Location || "—"}</dd>
                </div>
              </dl>
              <Link className="link" href="/profile">
                Edit profile
              </Link>
            </Card>
            <Card>
              <h2>Next steps</h2>
              <ActionList
                items={[
                  { href: "/mentorships", label: "Mentorship", hint: "Accept, suspend, or email student requests" },
                  { href: "/jobs", label: "Referral Hub", hint: "Post roles and update application status" },
                  { href: "/profile", label: "Mentor badge", hint: "Stay open to mentor so students can find you" },
                  { href: "/alumni", label: "Alumni directory", hint: "Browse peers and get in touch" },
                ]}
              />
            </Card>
          </div>
        </>
      )}

      {user.role === "student" && (
        <>
          <div className="grid stats">
            <Stat value={mine.applications || 0} label="Job applications" />
            <Stat value={mine.mentorships || 0} label="Mentorship requests" />
            <Stat value={mine.rsvps || 0} label="Event RSVPs" />
            <Stat value={t.upcomingEvents} label="Upcoming events" />
          </div>
          <div className="grid two" style={{ marginTop: 16 }}>
            <Card className="profile-snap">
              <h2>Your profile</h2>
              {p.Completeness != null || p.Degree || p.GradYear || p.Location ? (
                <dl>
                  <div>
                    <dt>Completeness</dt>
                    <dd>{p.Completeness ?? 0}%</dd>
                  </div>
                  <div>
                    <dt>Degree</dt>
                    <dd>{p.Degree || "—"}</dd>
                  </div>
                  <div>
                    <dt>Expected year</dt>
                    <dd>{p.GradYear || "—"}</dd>
                  </div>
                  <div>
                    <dt>Location</dt>
                    <dd>{p.Location || "—"}</dd>
                  </div>
                </dl>
              ) : (
                <p className="muted">Complete your profile so alumni and mentors can understand your goals.</p>
              )}
              <Link className="link" href="/profile">
                Edit profile
              </Link>
            </Card>
            <Card>
              <h2>Next steps</h2>
              <ActionList
                items={[
                  { href: "/mentors", label: "Find a mentor", hint: "Request guidance from an open alumnus" },
                  { href: "/jobs", label: "Referral Hub", hint: "Apply to recommended roles" },
                  { href: "/events", label: "Events", hint: "RSVP to campus networking sessions" },
                  { href: "/alumni", label: "Alumni directory", hint: "Explore professional profiles" },
                ]}
              />
            </Card>
          </div>
        </>
      )}

      {user.role === "admin" && (
        <>
          <div className="grid stats stats-6">
            <Stat value={t.pending} label="Pending verifications" />
            <Stat value={t.alumni} label="Verified alumni" />
            <Stat value={t.students} label="Students" />
            <Stat value={t.openJobs} label="Open referrals" />
            <Stat value={t.activeMentorships} label="Active mentorships" />
            <Stat value={t.upcomingEvents} label="Upcoming events" />
          </div>
          <div className="grid two" style={{ marginTop: 16 }}>
            <Card>
              <h2>Alumni by department</h2>
              <p className="muted">Verified alumni distribution across the catalog.</p>
              {depts.map((d: any) => (
                <div className="bar-row" key={d.Department}>
                  <span>{d.Department}</span>
                  <span>
                    <i style={{ width: `${(d.c / maxDept) * 100}%` }} />
                  </span>
                  <strong>{d.c}</strong>
                </div>
              ))}
            </Card>
            <Card>
              <h2>Administration</h2>
              <ActionList
                items={[
                  { href: "/profile", label: "My profile", hint: "Update your name, department, and contact details" },
                  { href: "/admin/users", label: "Verify users", hint: `${t.pending} accounts awaiting approval` },
                  { href: "/admin/departments", label: "Departments", hint: "Add or restore department codes" },
                  { href: "/jobs", label: "Job posts", hint: "Moderate Referral Hub listings" },
                  { href: "/mentorships", label: "Mentorship", hint: "Oversee Accept / Suspend / Get in Touch" },
                  { href: "/events", label: "Events", hint: "Create and manage campus events" },
                  { href: "/reports", label: "Reports", hint: "Export employment and programme data" },
                ]}
              />
              {(data.mentorshipByStatus || []).length > 0 ? (
                <>
                  <h2 style={{ marginTop: 20 }}>Mentorship status</h2>
                  <ul className="status-list">
                    {(data.mentorshipByStatus || []).map((s: any) => (
                      <li key={s.Status}>
                        <span>{s.Status === "declined" ? "suspended" : s.Status}</span>
                        <strong>{s.c}</strong>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </Card>
          </div>
        </>
      )}

      {user.role === "viewer" && (
        <>
          <div className="grid stats">
            <Stat value={t.alumni} label="Verified alumni" />
            <Stat value={t.activeMentorships} label="Active mentorships" />
            <Stat value={t.openJobs} label="Open referrals" />
            <Stat value={t.upcomingEvents} label="Upcoming events" />
          </div>
          <div className="grid two" style={{ marginTop: 16 }}>
            <Card>
              <h2>Alumni by department</h2>
              <p className="muted">Graduate outcomes by department for programme review.</p>
              {depts.map((d: any) => (
                <div className="bar-row" key={d.Department}>
                  <span>{d.Department}</span>
                  <span>
                    <i style={{ width: `${(d.c / maxDept) * 100}%` }} />
                  </span>
                  <strong>{d.c}</strong>
                </div>
              ))}
            </Card>
            <Card>
              <h2>Accreditation</h2>
              <p className="muted">Read-only extracts for HEC-style review.</p>
              <ActionList
                items={[{ href: "/reports", label: "Accreditation reports", hint: "Export employment, mentorship, and events as CSV or PDF" }]}
              />
            </Card>
          </div>
        </>
      )}
    </>
  );
}
