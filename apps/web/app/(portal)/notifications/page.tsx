"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, Empty, PageHead } from "@/components/ui";

export default function NotificationsPage() {
  const [items, setItems] = useState<any[]>([]);

  function load() {
    api<{ notifications: any[] }>("/api/notifications")
      .then((d) => setItems(d.notifications))
      .catch(() => {});
  }
  useEffect(() => {
    load();
  }, []);

  async function read(id: number) {
    await api(`/api/notifications/${id}/read`, { method: "PATCH" });
    load();
  }
  async function readAll() {
    await api("/api/notifications/read-all", { method: "POST" });
    load();
  }

  return (
    <>
      <PageHead
        kicker="Inbox"
        title="Notifications"
        actions={
          <button className="btn ghost" onClick={readAll}>
            Mark all read
          </button>
        }
      />
      {items.length === 0 ? (
        <Empty title="No notifications" text="Job recommendations, mentorship decisions, and new events appear here." />
      ) : (
        <div className="grid">
          {items.map((n) => (
            <Card key={n.NotificationID}>
              <div className="page-head">
                <div>
                  <p className="kicker">{n.Type}</p>
                  <h2>{n.Title}</h2>
                </div>
                {!n.IsRead ? (
                  <button className="btn small" onClick={() => read(n.NotificationID)}>
                    Mark read
                  </button>
                ) : (
                  <span className="muted tiny">Read</span>
                )}
              </div>
              <p>{n.Body}</p>
              <p className="tiny muted">{new Date(n.CreatedAt).toLocaleString("en-PK")}</p>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
