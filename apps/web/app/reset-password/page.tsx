"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api } from "@/lib/api";
import { ErrorNote, Field, PasswordInput } from "@/components/ui";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!token) {
      setError("This reset link is missing a token. Request a new link from the sign-in page.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setBusy(true);
    try {
      await api<{ message: string }>("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      router.replace("/?reset=1");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-card" onSubmit={submit}>
      <p className="kicker">Reset password</p>
      <h2>Choose a new password</h2>
      {!token ? <ErrorNote error="This reset link is invalid. Request a new one from the sign-in page." /> : null}
      <ErrorNote error={error} />
      <Field label="New password (min 8 characters)">
        <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required disabled={!token} autoComplete="new-password" />
      </Field>
      <Field label="Confirm password">
        <PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={8} required disabled={!token} autoComplete="new-password" />
      </Field>
      <button className="btn" disabled={busy || !token}>
        {busy ? "Updating…" : "Update password"}
      </button>
      <p>
        <Link className="link" href="/forgot-password">
          Request a new link
        </Link>
        {" · "}
        <Link className="link" href="/">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="auth-layout">
      <section className="hero">
        <div>
          <div className="hero-kicker">Account recovery</div>
          <h1>Set a new password.</h1>
          <p>Use the link from your email, then sign in with the new password.</p>
        </div>
        <div className="hero-foot">AMS v1.0 · Role-based access</div>
      </section>
      <section className="auth-panel">
        <Suspense fallback={<div className="auth-card">Loading…</div>}>
          <ResetPasswordForm />
        </Suspense>
      </section>
    </div>
  );
}
