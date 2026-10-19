"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, Empty, ErrorNote, PageHead, Status, useToast } from "@/components/ui";
import { formatDepartment } from "@/lib/departments";

async function openContactEmail(email: string, subject?: string) {
  const address = String(email || "").trim();
  if (!address) return;
  try {
    await navigator.clipboard.writeText(address);
  } catch {
    /* clipboard may be blocked; still open Gmail */
  }
  const params = new URLSearchParams({ view: "cm", fs: "1", to: address });
  if (subject) params.set("su", subject);
  window.open(`https://mail.google.com/mail/?${params.toString()}`, "_blank", "noopener,noreferrer");
}

function displayStatus(status: string) {
  if (status === "declined") return "suspended";
  return status;
}

export default function MentorshipsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState("");

  async function load() {
    try {
      const d = await api<{ mentorships: any[] }>("/api/mentorships");
      setRows(d.mentorships);
    } catch (err: any) {
      setError(err.message);
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function act(id: number, action: "accept" | "suspend") {
    setError("");
    try {
      await api(`/api/mentorships/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      toast.show(action === "accept" ? "Request accepted." : "Request suspended.");
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function getInTouch(m: any) {
    if (!m.StudentEmail) {
      setError("Student email is not available for this request.");
      return;
    }
    await openContactEmail(m.StudentEmail, `AMS mentorship — ${m.StudentName}`);
    toast.show("Student email copied — opening Gmail.");
  }

  const counts = {
    pending: rows.filter((r) => r.Status === "pending").length,
    active: rows.filter((r) => r.Status === "active").length,
    suspended: rows.filter((r) => r.Status === "declined").length,
  };

  return (
    <>
      <PageHead kicker="Alumni–Student Bridge" title="Mentorship requests" />
      <ErrorNote error={error} />
      <div className="grid stats" style={{ marginBottom: 16 }}>
        <Card className="stat">
          <b>{counts.pending}</b>
          <span>Pending</span>
        </Card>
        <Card className="stat">
          <b>{counts.active}</b>
          <span>Active</span>
        </Card>
        <Card className="stat">
          <b>{counts.suspended}</b>
          <span>Suspended</span>
        </Card>
      </div>

      {rows.length === 0 ? (
        <Empty
          title="No mentorship requests yet"
          text="When a student sends a request from Find a mentor, it appears here for Accept, Suspend, or Get in Touch."
        />
      ) : (
        <div className="grid">
          {rows.map((m) => (
            <Card key={m.MentorshipID}>
              <div className="page-head">
                <div>
                  <p className="kicker">{formatDepartment(m.StudentDepartment) || "Student"}</p>
                  <h2>
                    {m.StudentName}
                    {user?.role === "admin" ? ` · mentor ${m.AlumniName}` : ""}
                  </h2>
                </div>
                <Status value={displayStatus(m.Status)} />
              </div>
              <p>{m.PersonalStatement}</p>
              <p className="tiny muted">
                Requested {m.RequestedAt ? String(m.RequestedAt).slice(0, 10) : "—"}
                {m.AcceptedAt ? ` · Accepted ${String(m.AcceptedAt).slice(0, 10)}` : ""}
              </p>
              {(user?.role === "alumni" || user?.role === "admin") && (m.Status === "pending" || m.Status === "active") ? (
                <div className="actions" style={{ marginTop: 12 }}>
                  {m.Status === "pending" ? (
                    <button className="btn" type="button" onClick={() => act(m.MentorshipID, "accept")}>
                      Accept
                    </button>
                  ) : null}
                  <button className="btn" type="button" onClick={() => getInTouch(m)}>
                    Get in Touch
                  </button>
                  <button className="btn ghost" type="button" onClick={() => act(m.MentorshipID, "suspend")}>
                    Suspend
                  </button>
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
