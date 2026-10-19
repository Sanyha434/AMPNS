import { query } from "../db";

export async function notify(
  userId: number,
  type: string,
  title: string,
  body: string,
  payload: Record<string, unknown> = {}
) {
  await query(
    "INSERT INTO Notifications (UserID, Type, Title, Body, Payload) VALUES (?, ?, ?, ?, ?)",
    [userId, type, title, body, JSON.stringify(payload)]
  );
}

export function calcCompleteness(p: {
  phone?: string | null;
  location?: string | null;
  company?: string | null;
  jobTitle?: string | null;
  industry?: string | null;
  gradYear?: number | null;
  degree?: string | null;
  bio?: string | null;
  linkedInURL?: string | null;
  skillCount?: number;
}) {
  let score = 0;
  if (p.phone && p.location) score += 20;
  else if (p.phone || p.location) score += 10;
  if (p.company && p.jobTitle && p.industry && p.gradYear && p.degree) score += 40;
  else {
    const n = [p.company, p.jobTitle, p.industry, p.gradYear, p.degree].filter(Boolean).length;
    score += n * 8;
  }
  if ((p.skillCount || 0) >= 3) score += 20;
  else if ((p.skillCount || 0) >= 1) score += 10;
  if (p.bio) score += 10;
  if (p.linkedInURL) score += 10;
  return Math.min(100, score);
}

export function isBatchMate(
  a: { department?: string | null; gradYear?: number | null },
  b: { department?: string | null; gradYear?: number | null }
) {
  return Boolean(a.department && b.department && a.gradYear && b.gradYear && a.department === b.department && a.gradYear === b.gradYear);
}
