"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, downloadFile } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, Empty, ErrorNote, PageHead, Status, useToast } from "@/components/ui";
import { formatDepartment } from "@/lib/departments";

function monthMatrix(year: number, month: number) {
  const first = new Date(year, month, 1);
  const start = first.getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(start).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return cells;
}

export default function EventsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [events, setEvents] = useState<any[]>([]);
  const [rsvps, setRsvps] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [people, setPeople] = useState<any[]>([]);
  const now = new Date();
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [view, setView] = useState<"calendar" | "list">("calendar");

  function load() {
    api<{ events: any[] }>("/api/events")
      .then((d) => setEvents(d.events))
      .catch((err: any) => setError(err.message));
    api<{ rsvps: { EventID: number }[] }>("/api/events/me/rsvps")
      .then((d) => setRsvps(d.rsvps.map((r) => r.EventID)))
      .catch(() => {});
  }
  useEffect(() => {
    if (user) load();
  }, [user]);

  const cells = useMemo(() => monthMatrix(cursor.y, cursor.m), [cursor]);
  const byDay: Record<number, any[]> = {};
  for (const e of events) {
    const d = new Date(e.EventDate);
    if (d.getFullYear() === cursor.y && d.getMonth() === cursor.m) {
      const day = d.getDate();
      byDay[day] = byDay[day] || [];
      byDay[day].push(e);
    }
  }

  async function rsvp(id: number, going: boolean) {
    setError("");
    try {
      if (going) {
        await api(`/api/events/${id}/rsvp`, { method: "POST" });
        toast.show("RSVP confirmed.");
      } else {
        await api(`/api/events/${id}/rsvp`, { method: "DELETE" });
        toast.show("RSVP cancelled.");
      }
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function showAttendance(id: number) {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setError("");
    try {
      const d = await api<{ participants: any[] }>(`/api/events/${id}/participants`);
      setPeople(d.participants);
      setOpenId(id);
    } catch (err: any) {
      setError(err.message);
    }
  }

  const monthLabel = new Date(cursor.y, cursor.m, 1).toLocaleString("en-PK", { month: "long", year: "numeric" });
  const canManage = user?.role === "admin";
  const canReport = user?.role === "admin" || user?.role === "viewer";

  return (
    <>
      <PageHead
        kicker="Events & networking"
        title="Campus calendar"
        actions={
          <>
            <button className="btn ghost" onClick={() => setView(view === "calendar" ? "list" : "calendar")}>
              {view === "calendar" ? "List view" : "Calendar view"}
            </button>
            {canManage ? (
              <Link className="btn" href="/events/new">
                Create event
              </Link>
            ) : null}
          </>
        }
      />
      <ErrorNote error={error} />
      {view === "calendar" ? (
        <Card>
          <div className="page-head">
            <h2>{monthLabel}</h2>
            <div className="actions">
              <button className="btn ghost small" onClick={() => setCursor({ y: cursor.m === 0 ? cursor.y - 1 : cursor.y, m: cursor.m === 0 ? 11 : cursor.m - 1 })}>
                Prev
              </button>
              <button className="btn ghost small" onClick={() => setCursor({ y: cursor.m === 11 ? cursor.y + 1 : cursor.y, m: (cursor.m + 1) % 12 })}>
                Next
              </button>
            </div>
          </div>
          <div className="cal">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <b key={d}>{d}</b>
            ))}
            {cells.map((day, i) => (
              <div key={i} className={day ? "" : "muted-day"}>
                {day}
                {(byDay[day || -1] || []).map((e) => (
                  <div
                    key={e.EventID}
                    className="tiny"
                    onClick={() => document.getElementById(`event-${e.EventID}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                  >
                    {e.Title}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Card>
      ) : null}
      <div className="grid" style={{ marginTop: 16 }}>
        {events.length === 0 ? (
          <Empty title="No events scheduled" text="Administrators create events. Alumni and students RSVP." />
        ) : (
          events.map((e) => {
            const going = rsvps.includes(e.EventID);
            const full = e.GoingCount >= e.Capacity;
            return (
              <Card key={e.EventID} className="" style={{ scrollMarginTop: 16 }}>
                <div id={`event-${e.EventID}`} />
                <div className="page-head">
                  <div>
                    <p className="kicker">{formatDepartment(e.Department) === "—" ? "All departments" : formatDepartment(e.Department)}</p>
                    <h2>{e.Title}</h2>
                  </div>
                  <span className="chip">
                    {e.GoingCount}/{e.Capacity} RSVP
                  </span>
                </div>
                <p>{e.Description}</p>
                <p className="muted">
                  {new Date(e.EventDate).toLocaleString("en-PK")} · {e.VenueDetails}
                </p>
                <div className="actions">
                  {(user?.role === "alumni" || user?.role === "student") &&
                    (going ? (
                      <button className="btn ghost" onClick={() => rsvp(e.EventID, false)}>
                        Cancel RSVP
                      </button>
                    ) : (
                      <button className="btn" disabled={full} onClick={() => rsvp(e.EventID, true)}>
                        {full ? "At capacity" : "RSVP"}
                      </button>
                    ))}
                  {canManage && (
                    <Link className="btn ghost" href={`/events/${e.EventID}/edit`}>
                      Edit
                    </Link>
                  )}
                  {canReport && (
                    <>
                      <button className="btn ghost" onClick={() => showAttendance(e.EventID)}>
                        {openId === e.EventID ? "Hide attendance" : "Attendance"}
                      </button>
                      <button className="btn brass small" onClick={() => downloadFile(`/api/events/${e.EventID}/participants?format=csv`, `event-${e.EventID}-attendance.csv`)}>
                        Export CSV
                      </button>
                    </>
                  )}
                </div>
                {openId === e.EventID && (
                  <table className="table" style={{ marginTop: 12 }}>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Role</th>
                        <th>Department</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {people.length === 0 ? (
                        <tr>
                          <td colSpan={4}>No RSVPs yet.</td>
                        </tr>
                      ) : (
                        people.map((p) => (
                          <tr key={p.UserID}>
                            <td>{p.FullName}</td>
                            <td>{p.Role}</td>
                            <td>{formatDepartment(p.Department)}</td>
                            <td>
                              <Status value={p.RSVPStatus} />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}
              </Card>
            );
          })
        )}
      </div>
    </>
  );
}
