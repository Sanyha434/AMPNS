"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, ErrorNote, PageHead, Status, useToast } from "@/components/ui";
import { formatDepartment } from "@/lib/departments";

const ASSIGNABLE_ROLES = ["alumni", "student", "viewer"] as const;

export default function AdminUsersPage() {
  const toast = useToast();
  const [status, setStatus] = useState("pending");
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<Record<number, string>>({});
  const [error, setError] = useState("");

  function load() {
    api<{ users: any[] }>(`/api/admin/users?status=${status}`)
      .then((d) => {
        setUsers(d.users);
        const next: Record<number, string> = {};
        for (const u of d.users) next[u.UserID] = u.Role;
        setRoles(next);
      })
      .catch((err: any) => setError(err.message));
  }
  useEffect(() => {
    load();
  }, [status]);

  async function verify(id: number) {
    setError("");
    try {
      await api(`/api/admin/users/${id}/verify`, { method: "POST" });
      toast.show("Account verified.");
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function suspend(id: number) {
    setError("");
    try {
      await api(`/api/admin/users/${id}/suspend`, { method: "POST" });
      toast.show("Account suspended.");
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function assignRole(id: number) {
    setError("");
    const role = roles[id];
    if (!role) return;
    try {
      await api(`/api/admin/users/${id}/role`, { method: "PATCH", body: JSON.stringify({ role }) });
      toast.show(`Role set to ${role}. They must sign in again.`);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageHead kicker="Administration" title="Verify users and assign roles" />
      <ErrorNote error={error} />
      <div className="filters">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="suspended">Suspended</option>
          <option value="all">All</option>
        </select>
      </div>
      <Card>
        {users.length === 0 ? (
          <p className="muted">No accounts in this filter.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>University ID</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.UserID}>
                  <td>
                    {u.FullName}
                    <div className="tiny muted">{formatDepartment(u.Department)}</div>
                  </td>
                  <td>{u.Email}</td>
                  <td>
                    <div className="actions">
                      <select
                        value={roles[u.UserID] || u.Role}
                        onChange={(e) => setRoles((prev) => ({ ...prev, [u.UserID]: e.target.value }))}
                      >
                        {ASSIGNABLE_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      {(roles[u.UserID] || u.Role) !== u.Role ? (
                        <button className="btn small" onClick={() => assignRole(u.UserID)}>
                          Save role
                        </button>
                      ) : null}
                    </div>
                  </td>
                  <td>{u.UniversityID || "—"}</td>
                  <td>
                    <Status value={u.IsSuspended ? "declined" : u.IsVerified ? "verified" : "pending"} />
                  </td>
                  <td>
                    <div className="actions">
                      {!u.IsVerified && !u.IsSuspended ? (
                        <button className="btn small" onClick={() => verify(u.UserID)}>
                          Verify
                        </button>
                      ) : null}
                      {!u.IsSuspended ? (
                        <button className="btn ghost small" onClick={() => suspend(u.UserID)}>
                          Suspend
                        </button>
                      ) : null}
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
