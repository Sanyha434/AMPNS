"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, ErrorNote, PageHead, Status, useToast } from "@/components/ui";
import { formatDepartment } from "@/lib/departments";

const APP_STATUSES = ["applied", "reviewing", "referred", "rejected"] as const;

export default function JobDetailPage() {
  const params = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState<any>(null);
  const [coverNote, setCoverNote] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  function load() {
    api(`/api/jobs/${params.id}`).then(setData).catch((err: any) => setError(err.message));
  }
  useEffect(() => {
    load();
  }, [params.id]);

  async function apply(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api(`/api/jobs/${params.id}/apply`, { method: "POST", body: JSON.stringify({ coverNote }) });
      setMsg("Application submitted.");
      toast.show("Application submitted to the Referral Hub.");
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function setApplicationStatus(applicationId: number, status: string) {
    setError("");
    try {
      await api(`/api/jobs/applications/${applicationId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      toast.show(`Application marked ${status}.`);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  if (!data) return null;
  const j = data.job;
  const canManageApps = user?.userId === j.PostedByUserID || user?.role === "admin";

  return (
    <>
      <PageHead kicker={j.Company} title={j.Title} />
      <div className="grid two">
        <Card>
          <p>{j.Description}</p>
          <p>
            <strong>Requirements:</strong> {j.Requirements}
          </p>
          <p>
            {j.Location} · Last date to apply {j.Deadline ? String(j.Deadline).slice(0, 10) : "open"} · Posted by {j.PostedByName}
          </p>
          {j.LinkedInJobUrl ? (
            <p style={{ marginBottom: 12 }}>
              <a className="btn" href={`/api/jobs/${j.JobID}/linkedin`} target="_blank" rel="noopener noreferrer">
                Apply on LinkedIn
              </a>
            </p>
          ) : null}
          <ErrorNote error={error} />
          {user?.role === "student" && !data.myApplication && (
            <form onSubmit={apply}>
              {msg ? <p>{msg}</p> : null}
              <textarea placeholder="Short note to the referring alumnus" value={coverNote} onChange={(e) => setCoverNote(e.target.value)} />
              <div style={{ height: 8 }} />
              <button className="btn">Apply via Referral Hub</button>
            </form>
          )}
          {data.myApplication ? (
            <p>
              You have already applied to this listing. Status: <Status value={data.myApplication.Status || "applied"} />
            </p>
          ) : null}
          {user?.role === "admin" ? (
            <div className="actions" style={{ marginTop: 12 }}>
              <button
                className="btn ghost"
                onClick={async () => {
                  setError("");
                  try {
                    await api(`/api/admin/jobs/${j.JobID}/moderate`, {
                      method: "POST",
                      body: JSON.stringify({ isActive: !j.IsActive }),
                    });
                    toast.show(j.IsActive ? "Listing closed." : "Listing reopened.");
                    load();
                  } catch (err: any) {
                    setError(err.message);
                  }
                }}
              >
                {j.IsActive ? "Close listing" : "Reopen listing"}
              </button>
            </div>
          ) : null}
        </Card>
        {canManageApps && (
          <Card>
            <h2>Applications</h2>
            {(data.applications || []).length === 0 ? (
              <p>No applications yet.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Note</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.applications.map((a: any) => (
                    <tr key={a.ApplicationID}>
                      <td>
                        {a.FullName}
                        <div className="tiny muted">{formatDepartment(a.Department)}</div>
                      </td>
                      <td>{a.CoverNote || "—"}</td>
                      <td>
                        <select
                          value={a.Status || "applied"}
                          onChange={(e) => setApplicationStatus(a.ApplicationID, e.target.value)}
                        >
                          {APP_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
