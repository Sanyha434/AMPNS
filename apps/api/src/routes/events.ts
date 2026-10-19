import { Router } from "express";
import { query, queryOne } from "../db";
import { requireAuth } from "../middleware/auth";
import { notify } from "../lib/helpers";
import { canonicalDepartment } from "../lib/departments";

const router = Router();

function parseId(param: string) {
  const id = Number(param);
  return Number.isInteger(id) && id > 0 ? id : null;
}

router.get("/", requireAuth(), async (_req, res) => {
  const events = await query(
    `SELECT e.*, u.FullName AS CreatedByName,
      (SELECT COUNT(*) FROM Event_Participants ep WHERE ep.EventID = e.EventID AND ep.RSVPStatus = 'going') AS GoingCount
     FROM Events e JOIN Users u ON u.UserID = e.CreatedByUserID
     ORDER BY e.EventDate ASC`
  );
  res.json({ events });
});

router.post("/", requireAuth(["admin"]), async (req, res) => {
  const { title, description, eventDate, department, capacity, venueDetails } = req.body || {};
  if (!title || !eventDate) return res.status(400).json({ error: "Title and event date are required" });
  const when = String(eventDate).replace("T", " ").slice(0, 19);
  const dept = (await canonicalDepartment(department)) || department || null;
  const result = await query<any>(
    `INSERT INTO Events (CreatedByUserID, Title, Description, EventDate, Department, Capacity, VenueDetails)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.user!.userId, title, description || null, when, dept, Number(capacity) || 100, venueDetails || null]
  );
  const users = dept
    ? await query("SELECT UserID FROM Users WHERE IsVerified = 1 AND Role IN ('alumni','student') AND Department = ?", [dept])
    : await query("SELECT UserID FROM Users WHERE IsVerified = 1 AND Role IN ('alumni','student') LIMIT 80");
  for (const u of users as any[]) {
    await notify(u.UserID, "event", `New event: ${title}`, description || "A new university event is open for RSVP.", { eventId: result.insertId });
  }
  const event = await queryOne("SELECT * FROM Events WHERE EventID = ?", [result.insertId]);
  res.status(201).json({ event });
});

router.put("/:id", requireAuth(["admin"]), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ error: "Event not found" });
  const { title, description, eventDate, department, capacity, venueDetails } = req.body || {};
  const when = eventDate ? String(eventDate).replace("T", " ").slice(0, 19) : null;
  await query(
    `UPDATE Events SET Title=?, Description=?, EventDate=?, Department=?, Capacity=?, VenueDetails=? WHERE EventID=?`,
    [title, description || null, when, (await canonicalDepartment(department)) || department || null, Number(capacity) || 100, venueDetails || null, id]
  );
  res.json({ message: "Event updated" });
});

router.post("/:id/rsvp", requireAuth(["alumni", "student"]), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ error: "Event not found" });
  const event = await queryOne("SELECT * FROM Events WHERE EventID = ?", [id]);
  if (!event) return res.status(404).json({ error: "Event not found" });
  const existing = await queryOne("SELECT * FROM Event_Participants WHERE EventID = ? AND UserID = ?", [id, req.user!.userId]);
  if (existing && existing.RSVPStatus === "going") {
    return res.status(409).json({ error: "You have already RSVP'd. You can cancel instead." });
  }
  const going = await queryOne(
    "SELECT COUNT(*) AS c FROM Event_Participants WHERE EventID = ? AND RSVPStatus = 'going'",
    [id]
  );
  if (going.c >= event.Capacity) {
    return res.status(400).json({ error: "Event is at capacity" });
  }
  if (existing) {
    await query("UPDATE Event_Participants SET RSVPStatus = 'going', RSVPAt = NOW() WHERE EventID = ? AND UserID = ?", [id, req.user!.userId]);
  } else {
    await query("INSERT INTO Event_Participants (EventID, UserID, RSVPStatus) VALUES (?, ?, 'going')", [id, req.user!.userId]);
  }
  res.json({ message: "RSVP confirmed" });
});

router.delete("/:id/rsvp", requireAuth(["alumni", "student"]), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ error: "Event not found" });
  await query("UPDATE Event_Participants SET RSVPStatus = 'cancelled' WHERE EventID = ? AND UserID = ?", [id, req.user!.userId]);
  res.json({ message: "RSVP cancelled" });
});

router.get("/me/rsvps", requireAuth(), async (req, res) => {
  const rows = await query(
    `SELECT EventID, RSVPStatus FROM Event_Participants WHERE UserID = ? AND RSVPStatus = 'going'`,
    [req.user!.userId]
  );
  res.json({ rsvps: rows });
});

router.get("/:id/participants", requireAuth(["admin", "viewer"]), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ error: "Event not found" });
  const rows = await query(
    `SELECT u.UserID, u.FullName, u.Email, u.Role, u.Department, ep.RSVPStatus, ep.RSVPAt
     FROM Event_Participants ep JOIN Users u ON u.UserID = ep.UserID
     WHERE ep.EventID = ? ORDER BY ep.RSVPAt`,
    [id]
  );
  if (String(req.query.format) === "csv") {
    const headers = ["FullName", "Email", "Role", "Department", "RSVPStatus", "RSVPAt"];
    const lines = [headers.join(",")];
    for (const r of rows as any[]) {
      lines.push(headers.map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(","));
    }
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="event-${id}-attendance.csv"`);
    return res.send(lines.join("\n"));
  }
  res.json({ participants: rows });
});

router.get("/:id", requireAuth(), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ error: "Event not found" });
  const event = await queryOne(
    `SELECT e.*, u.FullName AS CreatedByName,
      (SELECT COUNT(*) FROM Event_Participants ep WHERE ep.EventID = e.EventID AND ep.RSVPStatus = 'going') AS GoingCount
     FROM Events e JOIN Users u ON u.UserID = e.CreatedByUserID WHERE e.EventID = ?`,
    [id]
  );
  if (!event) return res.status(404).json({ error: "Event not found" });
  res.json({ event });
});

export default router;
