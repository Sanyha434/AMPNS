"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { ErrorNote, Field } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api<{ message: string }>("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setDone(data.message);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-layout">
      <section className="hero">
        <div>
          <div className="hero-kicker">Account recovery</div>
          <h1>Reset your portal password.</h1>
          <p>Enter the email on your AMS account. If it matches a record, we will send a secure reset link.</p>
        </div>
        <div className="hero-foot">AMS v1.0 · Role-based access</div>
      </section>
      <section className="auth-panel">
        <form className="auth-card" onSubmit={submit}>
          <p className="kicker">Forgot password</p>
          <h2>Email a reset link</h2>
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
              <Field label="University email">
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </Field>
              <button className="btn" disabled={busy}>
                {busy ? "Sending…" : "Send reset link"}
              </button>
              <p>
                Remembered it?{" "}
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
