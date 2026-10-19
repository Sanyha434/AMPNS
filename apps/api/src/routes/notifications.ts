import { Router } from "express";
import { query } from "../db";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.get("/", requireAuth(), async (req, res) => {
  const rows = await query(
    "SELECT * FROM Notifications WHERE UserID = ? ORDER BY CreatedAt DESC LIMIT 50",
    [req.user!.userId]
  );
  const unread = (rows as any[]).filter((n) => !n.IsRead).length;
  res.json({ notifications: rows, unread });
});

router.patch("/:id/read", requireAuth(), async (req, res) => {
  await query("UPDATE Notifications SET IsRead = 1 WHERE NotificationID = ? AND UserID = ?", [
    Number(req.params.id),
    req.user!.userId,
  ]);
  res.json({ message: "Read" });
});

router.post("/read-all", requireAuth(), async (req, res) => {
  await query("UPDATE Notifications SET IsRead = 1 WHERE UserID = ?", [req.user!.userId]);
  res.json({ message: "All read" });
});

export default router;
