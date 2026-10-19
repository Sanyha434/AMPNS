import { Router } from "express";
import { query, queryOne } from "../db";
import { requireAuth } from "../middleware/auth";
import {
  invalidateDepartmentCache,
  loadDepartments,
  numericCode,
} from "../lib/departments";

const router = Router();

function normalizeCode(raw: string) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 20);
}

function normalizeName(raw: string) {
  return String(raw || "").trim().slice(0, 100);
}

/** Active departments for dropdowns (any signed-in role). */
router.get("/", requireAuth(), async (_req, res) => {
  const departments = await loadDepartments(false);
  return res.json({
    departments: departments.map((d) => ({
      id: d.id,
      code: d.code,
      name: d.name,
      label: `${numericCode(d)} · ${d.name}`,
    })),
  });
});

export { normalizeCode, normalizeName };

export default router;
