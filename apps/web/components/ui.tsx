"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  formatDepartment,
  getDepartments,
  setDepartmentCatalog,
  subscribeDepartments,
  type Department,
} from "@/lib/departments";

export { DEPARTMENTS, formatDepartment, canonicalDepartment } from "@/lib/departments";

export function PageHead({ kicker, title, actions }: { kicker?: string; title: string; actions?: React.ReactNode }) {
  return (
    <div className="page-head">
      <div>
        {kicker ? <p className="kicker">{kicker}</p> : null}
        <h1>{title}</h1>
      </div>
      {actions ? <div className="actions">{actions}</div> : null}
    </div>
  );
}

export function Card({ children, className = "", style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <section className={`card ${className}`} style={style}>
      {children}
    </section>
  );
}

export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Status({ value }: { value: string }) {
  return <span className={`status s-${value}`}>{value}</span>;
}

export function ErrorNote({ error }: { error?: string | null }) {
  if (!error) return null;
  return <div className="error-note">{error}</div>;
}

const ToastCtx = createContext<{ show: (message: string) => void }>({ show: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState("");
  function show(next: string) {
    setMessage(next);
    window.setTimeout(() => setMessage(""), 3200);
  }
  return (
    <ToastCtx.Provider value={{ show }}>
      {children}
      {message ? <div className="toast">{message}</div> : null}
    </ToastCtx.Provider>
  );
}

export function useToast() {
  return useContext(ToastCtx);
}

export function DepartmentSelect({
  value,
  onChange,
  allowEmpty,
  emptyLabel = "All departments",
}: {
  value: string;
  onChange: (value: string) => void;
  allowEmpty?: boolean;
  emptyLabel?: string;
}) {
  const [options, setOptions] = useState<Department[]>(() => getDepartments());

  useEffect(() => {
    const unsub = subscribeDepartments(() => setOptions(getDepartments()));
    api<{ departments: Department[] }>("/api/departments")
      .then((d) => setDepartmentCatalog(d.departments))
      .catch(() => {});
    return unsub;
  }, []);

  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {allowEmpty ? <option value="">{emptyLabel}</option> : null}
      {options.map((d) => (
        <option key={d.code} value={d.code}>
          {d.label || `${String(d.id).padStart(2, "0")}-${d.code} · ${d.name}`}
        </option>
      ))}
    </select>
  );
}

export function DeptLabel({ value }: { value?: string | null }) {
  return <>{formatDepartment(value)}</>;
}

type PasswordInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">;

export function PasswordInput({ className = "", ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={`password-field ${className}`.trim()}>
      <input {...props} type={visible ? "text" : "password"} />
      <button
        type="button"
        className="password-toggle"
        aria-label={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible((v) => !v)}
        tabIndex={-1}
      >
        {visible ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}

export const INDUSTRIES = ["Software", "Telecommunications", "Banking", "Education", "Manufacturing", "Consulting", "Healthcare", "Public Sector"];
