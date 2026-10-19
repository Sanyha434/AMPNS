"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, DepartmentSelect, ErrorNote, Field, INDUSTRIES, PageHead, useToast } from "@/components/ui";
import { canonicalDepartment } from "@/lib/departments";

const STEPS_ALUMNI = ["Personal", "Professional & skills", "Privacy & mentor badge"];
const STEPS_STUDENT = ["Personal", "Professional & skills", "Privacy"];
const STEPS_ADMIN = ["Personal", "Professional & skills", "Privacy"];

type Emp = { company: string; jobTitle: string; startYear: string; endYear: string; isCurrent: boolean };

function emptyEmp(): Emp {
  return { company: "", jobTitle: "", startYear: "", endYear: "", isCurrent: false };
}

export default function ProfilePage() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const STEPS = user?.role === "alumni" ? STEPS_ALUMNI : user?.role === "admin" ? STEPS_ADMIN : STEPS_STUDENT;
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillDraft, setSkillDraft] = useState("");
  const [catalog, setCatalog] = useState<string[]>([]);
  const [employment, setEmployment] = useState<Emp[]>([emptyEmp()]);
  const [form, setForm] = useState<any>({
    fullName: "",
    department: "CS",
    phone: "",
    location: "",
    industry: "Software",
    gradYear: 2018,
    degree: "",
    bio: "",
    linkedInURL: "",
    mentorBadge: false,
    hideContact: false,
    hideFromNonBatch: false,
  });
  const [completeness, setCompleteness] = useState(0);

  useEffect(() => {
    api("/api/auth/me")
      .then((d) => {
        const p = d.profile || {};
        setForm((f: any) => ({
          ...f,
          fullName: d.user.fullName,
          department: canonicalDepartment(d.user.department) || d.user.department || f.department,
          phone: p.Phone || "",
          location: p.Location || "",
          industry: p.Industry || "Software",
          gradYear: p.GradYear || 2018,
          degree: p.Degree || "",
          bio: p.Bio || "",
          linkedInURL: p.LinkedInURL || "",
          mentorBadge: Boolean(p.MentorBadge),
          hideContact: Boolean(p.HideContact),
          hideFromNonBatch: Boolean(p.HideFromNonBatch),
        }));
        setCompleteness(p.Completeness || 0);
      })
      .catch((err: any) => setError(err.message));
    api("/api/profiles/me").then((d) => {
      setSkills((d.skills || []).map((s: any) => s.SkillName));
      const rows = (d.employment || []).map((e: any) => ({
        company: e.Company || "",
        jobTitle: e.JobTitle || "",
        startYear: e.StartYear ? String(e.StartYear) : "",
        endYear: e.EndYear ? String(e.EndYear) : "",
        isCurrent: Boolean(e.IsCurrent),
      }));
      setEmployment(rows.length ? rows : [emptyEmp()]);
    }).catch(() => {});
    api<{ skills: { SkillName: string }[] }>("/api/profiles/skills")
      .then((d) => setCatalog(d.skills.map((s) => s.SkillName)))
      .catch(() => {});
  }, []);

  function addSkill(name: string) {
    const n = name.trim();
    if (!n || skills.includes(n)) return;
    setSkills([...skills, n]);
    setSkillDraft("");
  }

  function updateEmp(i: number, patch: Partial<Emp>) {
    setEmployment(employment.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const data = await api<any>("/api/profiles/me", {
        method: "PUT",
        body: JSON.stringify({
          ...form,
          skills,
          employment: employment.filter((r) => r.company && r.jobTitle),
        }),
      });
      setCompleteness(data.profile.Completeness);
      await refresh();
      if (step < 2) setStep(step + 1);
      else toast.show("Profile saved.");
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageHead
        kicker={user?.role === "admin" ? "Administrator profile" : user?.role === "student" ? "Student profile" : "Alumni profile builder"}
        title="Your professional presence"
      />
      <Card>
        <div className="progress" style={{ marginBottom: 16 }}>
          <i style={{ width: `${completeness}%` }} />
        </div>
        <p className="muted">
          {user?.role === "admin"
            ? `Completeness ${completeness}% — keep your contact details current for portal notifications.`
            : `Completeness ${completeness}% — students see complete, mentor-ready profiles first.`}
        </p>
        <div className="wizard">
          {STEPS.map((s, i) => (
            <span key={s} className={i === step ? "on" : ""}>
              {i + 1}. {s}
            </span>
          ))}
        </div>
        <form onSubmit={save}>
          <ErrorNote error={error} />
          {step === 0 && (
            <>
              <Field label="Full name">
                <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </Field>
              <div className="row-2">
                <Field label="Department">
                  <DepartmentSelect value={form.department} onChange={(department) => setForm({ ...form, department })} />
                </Field>
                <Field label="City">
                  <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                </Field>
              </div>
              <Field label="Phone">
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </Field>
            </>
          )}
          {step === 1 && (
            <>
              <h2>Education details</h2>
              <div className="row-2">
                <Field label="Degree">
                  <input value={form.degree} onChange={(e) => setForm({ ...form, degree: e.target.value })} placeholder="BS Computer Science" />
                </Field>
                <Field label="Graduation year">
                  <input type="number" value={form.gradYear} onChange={(e) => setForm({ ...form, gradYear: Number(e.target.value) })} />
                </Field>
              </div>
              <Field label="Industry">
                <select value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })}>
                  {INDUSTRIES.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </Field>

              <h2 style={{ marginTop: 18 }}>Employment history</h2>
              {employment.map((row, i) => (
                <div className="emp-row" key={i}>
                  <div className="row-2">
                    <Field label="Company">
                      <input value={row.company} onChange={(e) => updateEmp(i, { company: e.target.value })} />
                    </Field>
                    <Field label="Job title">
                      <input value={row.jobTitle} onChange={(e) => updateEmp(i, { jobTitle: e.target.value })} />
                    </Field>
                  </div>
                  <div className="row-2">
                    <Field label="Start year">
                      <input value={row.startYear} onChange={(e) => updateEmp(i, { startYear: e.target.value })} />
                    </Field>
                    <Field label="End year">
                      <input value={row.endYear} onChange={(e) => updateEmp(i, { endYear: e.target.value })} disabled={row.isCurrent} placeholder={row.isCurrent ? "Present" : ""} />
                    </Field>
                  </div>
                  <label className="field">
                    <span>
                      <input type="checkbox" checked={row.isCurrent} onChange={(e) => updateEmp(i, { isCurrent: e.target.checked, endYear: e.target.checked ? "" : row.endYear })} /> Current role
                    </span>
                  </label>
                  {employment.length > 1 && (
                    <button type="button" className="btn ghost small" onClick={() => setEmployment(employment.filter((_, idx) => idx !== i))}>
                      Remove role
                    </button>
                  )}
                </div>
              ))}
              <button type="button" className="btn ghost small" onClick={() => setEmployment([...employment, emptyEmp()])}>
                Add another role
              </button>

              <h2 style={{ marginTop: 18 }}>Skills</h2>
              <div className="skill-box">
                {skills.map((s) => (
                  <span className="chip" key={s}>
                    {s}
                    <button type="button" onClick={() => setSkills(skills.filter((x) => x !== s))} aria-label={`Remove ${s}`}>
                      ×
                    </button>
                  </span>
                ))}
                <input
                  list="skill-catalog"
                  placeholder="Type a skill and press Enter"
                  value={skillDraft}
                  onChange={(e) => setSkillDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkill(skillDraft);
                    }
                  }}
                />
              </div>
              <datalist id="skill-catalog">
                {catalog.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
              <Field label="Bio">
                <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
              </Field>
              <Field label="LinkedIn URL">
                <input value={form.linkedInURL} onChange={(e) => setForm({ ...form, linkedInURL: e.target.value })} />
              </Field>
            </>
          )}
          {step === 2 && (
            <>
              {user?.role === "alumni" ? (
                <label className="field">
                  <span>
                    <input type="checkbox" checked={form.mentorBadge} onChange={(e) => setForm({ ...form, mentorBadge: e.target.checked })} /> Open to mentor (Alumni–Student Bridge)
                  </span>
                </label>
              ) : null}
              <label className="field">
                <span>
                  <input type="checkbox" checked={form.hideContact} onChange={(e) => setForm({ ...form, hideContact: e.target.checked })} /> Hide contact details from non-batch-mates
                </span>
              </label>
              <label className="field">
                <span>
                  <input type="checkbox" checked={form.hideFromNonBatch} onChange={(e) => setForm({ ...form, hideFromNonBatch: e.target.checked })} /> Extra privacy: hide contact unless same department and graduation year
                </span>
              </label>
            </>
          )}
          <div className="actions">
            {step > 0 && (
              <button type="button" className="btn ghost" onClick={() => setStep(step - 1)}>
                Back
              </button>
            )}
            <button className="btn">{step < 2 ? "Save and continue" : "Save profile"}</button>
          </div>
        </form>
      </Card>
    </>
  );
}
