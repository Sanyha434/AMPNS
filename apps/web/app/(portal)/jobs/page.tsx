"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, DepartmentSelect, Empty, PageHead, Status } from "@/components/ui";
import { formatDepartment } from "@/lib/departments";

export default function JobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [department, setDepartment] = useState("");
  const [mine, setMine] = useState(false);
  const [apps, setApps] = useState<any[]>([]);
  const [inbox, setInbox] = useState<any[]>([]);

  function load() {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (department) p.set("department", department);
    if (mine) p.set("mine", "1");
    api<{ jobs: any[] }>(`/api/jobs?${p}`)
      .then((d) => setJobs(d.jobs))
      .catch(() => setJobs([]));
    if (user?.role === "student") {
      api<{ applications: any[] }>("/api/jobs/applications/me")
        .then((d) => setApps(d.applications))
        .catch(() => {});
    }
    if (user?.role === "alumni" || user?.role === "admin") {
      api<{ applications: any[] }>("/api/jobs/applications/inbox")
        .then((d) => setInbox(d.applications))
        .catch(() => {});
    }
  }

  useEffect(() => {
    if (user) load();
  }, [user]);

  return (
    <>
      <PageHead
        kicker="Referral Hub"
        title="Peer-driven opportunities"
        actions={
          user?.role === "alumni" || user?.role === "admin" ? (
            <Link className="btn" href="/jobs/new">
              Post a listing
            </Link>
          ) : null
        }
      />
      <div className="filters">
        <input placeholder="Search title or company" value={q} onChange={(e) => setQ(e.target.value)} />
        <DepartmentSelect value={department} onChange={setDepartment} allowEmpty />
        {(user?.role === "alumni" || user?.role === "admin") && (
          <label className="field" style={{ marginBottom: 0 }}>
            <span>
              <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> My listings
            </span>
          </label>
        )}
        <button className="btn" onClick={load}>
          Search
        </button>
      </div>
      {user?.role === "student" && (
        <Card style={{ marginBottom: 16 }}>
          <h2>My applications</h2>
          {apps.length === 0 ? (
            <p className="muted">You have not applied through the Referral Hub yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Company</th>
                  <th>Applied</th>
                </tr>
              </thead>
              <tbody>
                {apps.map((a) => (
                  <tr key={a.ApplicationID}>
                    <td>
                      <Link className="link" href={`/jobs/${a.JobID}`}>
                        {a.Title}
                      </Link>
                    </td>
                    <td>{a.Company}</td>
                    <td>{a.AppliedAt ? String(a.AppliedAt).slice(0, 10) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      )}
      {(user?.role === "alumni" || user?.role === "admin") && (
        <Card style={{ marginBottom: 16 }}>
          <h2>{user?.role === "admin" ? "Applications across listings" : "Applications to my posts"}</h2>
          {inbox.length === 0 ? (
            <p className="muted">No applications yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Applied</th>
                </tr>
              </thead>
              <tbody>
                {inbox.map((a) => (
                  <tr key={a.ApplicationID}>
                    <td>
                      {a.FullName}
                      <div className="tiny muted">{formatDepartment(a.Department)}</div>
                    </td>
                    <td>
                      <Link className="link" href={`/jobs/${a.JobID}`}>
                        {a.Title}
                      </Link>
                    </td>
                    <td>
                      <Status value={a.Status || "applied"} />
                    </td>
                    <td>{a.AppliedAt ? String(a.AppliedAt).slice(0, 10) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      )}
      {jobs.length === 0 ? (
        <Empty title="No listings yet" text="Alumni and administrators can post roles and optionally recommend them to a department." />
      ) : (
        <div className="grid cards">
          {jobs.map((j) => (
            <Link key={j.JobID} href={`/jobs/${j.JobID}`}>
              <Card>
                <p className="kicker">{j.Company}</p>
                <h2>{j.Title}</h2>
                <p>
                  {j.Location} · last date to apply {j.Deadline ? String(j.Deadline).slice(0, 10) : "open"}
                </p>
                {j.LinkedInJobUrl ? <span className="chip">LinkedIn apply</span> : null}
                {j.RecommendToDepartment ? <span className="chip">Recommended to {formatDepartment(j.Department)}</span> : null}
                {user?.role === "admin" && !j.IsActive ? <span className="chip">Closed</span> : null}
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
