"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { Card, PageHead, useToast } from "@/components/ui";
import { formatDepartment } from "@/lib/departments";

async function openContactEmail(email: string) {
  const address = String(email || "").trim();
  if (!address) return;
  try {
    await navigator.clipboard.writeText(address);
  } catch {
    /* clipboard may be blocked; still open Gmail */
  }
  const url = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(address)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

export default function AlumniDetailPage() {
  const params = useParams();
  const toast = useToast();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api(`/api/profiles/${params.id}`).then(setData).catch(() => {});
  }, [params.id]);

  if (!data) return null;
  const p = data.profile;

  async function getInTouch() {
    if (!p.Email) return;
    await openContactEmail(p.Email);
    toast.show("Email copied — opening Gmail.");
  }

  return (
    <>
      <PageHead kicker={formatDepartment(p.Department)} title={p.FullName} />
      <div className="grid two">
        <Card>
          <p>
            {p.JobTitle} at {p.Company}
          </p>
          <p>
            {p.Industry} · {p.Degree} · Class of {p.GradYear} · {p.Location}
          </p>
          <p>{p.Bio}</p>
          <h2>Employment history</h2>
          {(data.employment || []).length === 0 ? (
            <p className="muted">No employment history listed.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Company</th>
                  <th>Years</th>
                </tr>
              </thead>
              <tbody>
                {data.employment.map((e: any) => (
                  <tr key={e.EmploymentID}>
                    <td>{e.JobTitle}</td>
                    <td>{e.Company}</td>
                    <td>
                      {e.StartYear || "—"} – {e.IsCurrent ? "present" : e.EndYear || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <h2 style={{ marginTop: 16 }}>Skills</h2>
          <div>
            {(data.skills || []).map((s: any) => (
              <span className="chip" key={s.SkillID}>
                {s.SkillName}
              </span>
            ))}
          </div>
        </Card>
        <Card>
          <h2>Contact</h2>
          {p.contactHidden ? (
            <p>Contact details are hidden by this alumnus’s privacy settings (visible to batch-mates).</p>
          ) : (
            <>
              <p>{p.Email}</p>
              <p>{p.Phone}</p>
              {p.LinkedInURL ? (
                <p>
                  <a className="link" href={p.LinkedInURL} target="_blank" rel="noreferrer">
                    LinkedIn
                  </a>
                </p>
              ) : null}
              {p.Email ? (
                <div className="actions" style={{ marginTop: 12 }}>
                  <button type="button" className="btn" onClick={getInTouch}>
                    Get in Touch
                  </button>
                </div>
              ) : null}
            </>
          )}
          {p.MentorBadge ? <p>This alumnus is open to mentorship on the Alumni–Student Bridge.</p> : null}
        </Card>
      </div>
    </>
  );
}
