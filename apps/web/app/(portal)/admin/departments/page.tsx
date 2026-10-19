"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, ErrorNote, Field, PageHead, Status, useToast } from "@/components/ui";
import { setDepartmentCatalog } from "@/lib/departments";

type AdminDepartment = {
  id: number;
  code: string;
  name: string;
  isActive: boolean;
  label: string;
};

export default function AdminDepartmentsPage() {
  const toast = useToast();
  const [rows, setRows] = useState<AdminDepartment[]>([]);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<Record<number, { code: string; name: string }>>({});

  function load() {
    api<{ departments: AdminDepartment[] }>("/api/admin/departments")
      .then((d) => {
        setRows(d.departments);
        const next: Record<number, { code: string; name: string }> = {};
        for (const row of d.departments) next[row.id] = { code: row.code, name: row.name };
        setEditing(next);
        setDepartmentCatalog(
          d.departments.filter((r) => r.isActive).map((r) => ({ id: r.id, code: r.code, name: r.name, label: r.label }))
        );
      })
      .catch((err: any) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api("/api/admin/departments", { method: "POST", body: JSON.stringify({ code, name }) });
      setCode("");
      setName("");
      toast.show("Department created.");
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function save(id: number) {
    setError("");
    const draft = editing[id];
    if (!draft) return;
    try {
      await api(`/api/admin/departments/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ code: draft.code, name: draft.name }),
      });
      toast.show("Department updated.");
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function toggleActive(id: number, isActive: boolean) {
    setError("");
    try {
      await api(`/api/admin/departments/${id}/${isActive ? "delete" : "activate"}`, { method: "POST" });
      toast.show(isActive ? "Department deleted." : "Department restored.");
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageHead kicker="Administration" title="Manage departments" />
      <ErrorNote error={error} />
      <Card>
        <h2>Add department</h2>
        <form className="form-grid" onSubmit={create}>
          <Field label="Code">
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. CS" required maxLength={20} />
          </Field>
          <Field label="Name">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Computer Science" required maxLength={100} />
          </Field>
          <div className="actions">
            <button className="btn" type="submit">
              Create
            </button>
          </div>
        </form>
        <p className="muted tiny">Codes are stored on users, jobs, and events. Delete hides a department from dropdowns without removing history; Restore brings it back.</p>
      </Card>
      <Card>
        {rows.length === 0 ? (
          <p className="muted">No departments yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Label</th>
                <th>Code</th>
                <th>Name</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id}>
                  <td className="tiny muted">{d.label}</td>
                  <td>
                    <input
                      value={editing[d.id]?.code ?? d.code}
                      onChange={(e) =>
                        setEditing((prev) => ({ ...prev, [d.id]: { ...(prev[d.id] || { code: d.code, name: d.name }), code: e.target.value } }))
                      }
                    />
                  </td>
                  <td>
                    <input
                      value={editing[d.id]?.name ?? d.name}
                      onChange={(e) =>
                        setEditing((prev) => ({ ...prev, [d.id]: { ...(prev[d.id] || { code: d.code, name: d.name }), name: e.target.value } }))
                      }
                    />
                  </td>
                  <td>{d.isActive ? <Status value="active" /> : <span className="muted tiny">Inactive</span>}</td>
                  <td>
                    <div className="actions">
                      <button className="btn small" type="button" onClick={() => save(d.id)}>
                        Save
                      </button>
                      <button className="btn ghost small" type="button" onClick={() => toggleActive(d.id, d.isActive)}>
                        {d.isActive ? "Delete" : "Restore"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
