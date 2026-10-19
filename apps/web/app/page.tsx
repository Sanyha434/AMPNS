"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, setToken } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ErrorNote, PasswordInput } from "@/components/ui";

const DEMOS = [
  { role: "Admin", email: "admin@usp.edu.pk" },
  { role: "Alumni", email: "alumni@usp.edu.pk" },
  { role: "Student", email: "student@usp.edu.pk" },
  { role: "Viewer", email: "viewer@usp.edu.pk" },
];

export default function LoginPage() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [email, setEmail] = useState("alumni@usp.edu.pk");
  const [password, setPassword] = useState("Password123!");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api<{ token?: string }>("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      if (data.token) setToken(data.token);
      await refresh();
      router.push("/dashboard");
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
          <div className="hero-kicker">University of Southern Punjab · Multan</div>
          <h1>The alumni ledger, rebuilt as a living network.</h1>
          <p>
            AMS replaces scattered spreadsheets with verified profiles, a peer Referral Hub, campus events, and the
            Alumni–Student Bridge — a structured mentorship lifecycle for HEC-ready reporting.
          </p>
        </div>
        <div className="hero-foot">Final Year Project · Department of Computer Science & IT</div>
      </section>
      <section className="auth-panel">
        <form className="auth-card" onSubmit={submit}>
          <p className="kicker">Sign in</p>
          <h2>Enter the portal</h2>
          <p>Use a verified university account. Demo passwords are all <code>Password123!</code></p>
          <div className="demo-grid">
            {DEMOS.map((d) => (
              <button type="button" key={d.email} onClick={() => setEmail(d.email)}>
                <strong>{d.role}</strong>
                <span>{d.email}</span>
              </button>
            ))}
          </div>
          <ErrorNote error={error} />
          <label className="field">
            <span>University email</span>
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
          </label>
          <label className="field">
            <span>Password</span>
            <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          </label>
          <p style={{ marginTop: "-4px", marginBottom: "12px" }}>
            <Link className="link" href="/forgot-password">
              Forgot password?
            </Link>
          </p>
          <button className="btn" disabled={busy}>
            {busy ? "Checking…" : "Continue"}
          </button>
          <p>
            New graduate or student? <Link className="link" href="/register">Request an account</Link>
          </p>
        </form>
      </section>
    </div>
  );
}
