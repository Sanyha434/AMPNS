"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { ErrorNote, Field, PasswordInput } from "@/components/ui";
import { formatDepartment } from "@/lib/departments";

type SheetRecord = {
  registrationNumber: string;
  fullName: string;
  email: string;
  programId: string;
  programName: string;
  department: string;
  status: string;
  role: "alumni" | "student";
};

export default function RegisterPage() {
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [password, setPassword] = useState("");
  const [record, setRecord] = useState<SheetRecord | null>(null);
  const [looking, setLooking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const lookupSeq = useRef(0);

  async function lookup(value: string) {
    const key = value.trim();
    const seq = ++lookupSeq.current;
    if (!key) {
      setRecord(null);
      setLooking(false);
      return;
    }
    setLooking(true);
    setError("");
    try {
      const data = await api<SheetRecord>(`/api/auth/lookup?registrationNumber=${encodeURIComponent(key)}`);
      if (seq !== lookupSeq.current) return;
      setRecord(data);
    } catch (err: any) {
      if (seq !== lookupSeq.current) return;
      setRecord(null);
      setError(err.message);
    } finally {
      if (seq === lookupSeq.current) setLooking(false);
    }
  }

  useEffect(() => {
    const key = registrationNumber.trim();
    setRecord((prev) => (prev && prev.registrationNumber.toLowerCase() !== key.toLowerCase() ? null : prev));
    if (!key) {
      lookupSeq.current += 1;
      setLooking(false);
      setError("");
      return;
    }
    const t = window.setTimeout(() => {
      void lookup(key);
    }, 400);
    return () => window.clearTimeout(t);
  }, [registrationNumber]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const key = registrationNumber.trim();
    if (!key) {
      setError("Registration number is required");
      return;
    }
    let current = record;
    if (!current || current.registrationNumber.toLowerCase() !== key.toLowerCase()) {
      setLooking(true);
      try {
        current = await api<SheetRecord>(`/api/auth/lookup?registrationNumber=${encodeURIComponent(key)}`);
        setRecord(current);
      } catch (err: any) {
        setRecord(null);
        setError(err.message);
        return;
      } finally {
        setLooking(false);
      }
    }
    setSubmitting(true);
    try {
      const data = await api<{ message: string }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ registrationNumber: key, password }),
      });
      setDone(data.message);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-layout">
      <section className="hero">
        <div>
          <div className="hero-kicker">Identity verification</div>
          <h1>Join the university network.</h1>
          <p>Enter your registration number to retrieve your official record. An administrator must verify your University ID before you can sign in.</p>
        </div>
        <div className="hero-foot">AMS v1.0 · Role-based access</div>
      </section>
      <section className="auth-panel">
        <form className="auth-card" onSubmit={submit}>
          <p className="kicker">Register</p>
          <h2>Create an account</h2>
          {done ? (
            <p>
              {done}{" "}
              <Link className="link" href="/">
                Return to sign in
              </Link>
            </p>
          ) : (
            <>
              <ErrorNote error={error} />
              <Field label="Registration number">
                <input
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  onBlur={() => void lookup(registrationNumber)}
                  placeholder="e.g. BSCS-0231A22-1"
                  autoComplete="off"
                  required
                />
              </Field>
              {looking ? <p className="lookup-status">Looking up your record…</p> : null}
              {record ? (
                <div className="record-summary" aria-live="polite">
                  <p className="kicker">University record</p>
                  <dl>
                    <div>
                      <dt>Full name</dt>
                      <dd>{record.fullName}</dd>
                    </div>
                    <div>
                      <dt>Email</dt>
                      <dd>{record.email}</dd>
                    </div>
                    <div>
                      <dt>Program</dt>
                      <dd>{record.programName || "—"}</dd>
                    </div>
                    <div>
                      <dt>Department</dt>
                      <dd>{formatDepartment(record.department) || "—"}</dd>
                    </div>
                    <div>
                      <dt>Role</dt>
                      <dd>{record.role === "alumni" ? "Alumni" : "Student"}</dd>
                    </div>
                  </dl>
                </div>
              ) : null}
              {record ? (
                <Field label="Password (min 8 characters)">
                  <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required autoComplete="new-password" />
                </Field>
              ) : null}
              <button className="btn" disabled={looking || submitting || !record}>
                {submitting ? "Submitting…" : "Submit for verification"}
              </button>
              <p>
                Already verified?{" "}
                <Link className="link" href="/">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </form>
      </section>
    </div>
  );
}
