"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { isValidLinkedInJobUrl } from "@/lib/linkedin";
import { Card, ErrorNote, Field, PageHead, useToast } from "@/components/ui";

export default function NewJobPage() {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    company: "",
    description: "",
    requirements: "",
    location: "Lahore",
    deadline: "",
    linkedInJobUrl: "",
    recommendToDepartment: true,
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!isValidLinkedInJobUrl(form.linkedInJobUrl)) {
      setError("Enter a valid LinkedIn job URL (https://www.linkedin.com/jobs/…), not a company page or other site");
      return;
    }
    try {
      const data = await api<{ job: { JobID: number } }>("/api/jobs", { method: "POST", body: JSON.stringify(form) });
      toast.show(form.recommendToDepartment ? "Listing published and recommended to your department." : "Listing published.");
      router.push(`/jobs/${data.job.JobID}`);
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageHead kicker="Referral Hub" title="Post a job listing" />
      <Card>
        <form onSubmit={submit}>
          <ErrorNote error={error} />
          <div className="row-2">
            <Field label="Title">
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </Field>
            <Field label="Company">
              <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} required />
            </Field>
          </div>
          <Field label="Description">
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          </Field>
          <Field label="Requirements">
            <textarea value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} />
          </Field>
          <div className="row-2">
            <Field label="Location">
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </Field>
            <Field label="Last date to apply">
              <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
            </Field>
          </div>
          <Field label="LinkedIn job link">
            <input
              type="url"
              value={form.linkedInJobUrl}
              onChange={(e) => setForm({ ...form, linkedInJobUrl: e.target.value })}
              placeholder="https://www.linkedin.com/jobs/view/…"
              required
            />
          </Field>
          <p className="muted" style={{ marginTop: "-4px", marginBottom: "12px", fontSize: "0.85rem" }}>
            Paste the LinkedIn job posting URL (<code>/jobs/view/…</code>), not the company page.
          </p>
          <label className="field">
            <span>
              <input
                type="checkbox"
                checked={form.recommendToDepartment}
                onChange={(e) => setForm({ ...form, recommendToDepartment: e.target.checked })}
              />{" "}
              Recommend to students in my department (sends in-app notifications)
            </span>
          </label>
          <button className="btn">Publish listing</button>
        </form>
      </Card>
    </>
  );
}
