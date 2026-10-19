import { query, queryOne } from "../db";

export type Department = {
  id: number;
  code: string;
  name: string;
  isActive?: boolean;
};

/** Seed defaults when the Departments table is empty (first boot / fresh DB). */
export const DEFAULT_DEPARTMENTS: Omit<Department, "id">[] = [
  { code: "CS", name: "Computer Science" },
  { code: "IT", name: "Information Technology" },
  { code: "SE", name: "Software Engineering" },
  { code: "EE", name: "Electrical Engineering" },
  { code: "BA", name: "Business Administration" },
  { code: "ENG", name: "English" },
  { code: "MATH", name: "Mathematics" },
];

let cache: Department[] | null = null;
let cacheAt = 0;
const CACHE_TTL_MS = 30_000;

export function numericCode(d: Department) {
  return `${String(d.id).padStart(2, "0")}-${d.code}`;
}

export function invalidateDepartmentCache() {
  cache = null;
  cacheAt = 0;
}

export async function loadDepartments(includeInactive = false): Promise<Department[]> {
  const now = Date.now();
  if (!includeInactive && cache && now - cacheAt < CACHE_TTL_MS) {
    return cache.filter((d) => d.isActive !== false);
  }
  const rows = await query(
    includeInactive
      ? "SELECT DepartmentID, Code, Name, IsActive FROM Departments ORDER BY DepartmentID"
      : "SELECT DepartmentID, Code, Name, IsActive FROM Departments WHERE IsActive = 1 ORDER BY DepartmentID"
  );
  const list = (rows as any[]).map((r) => ({
    id: r.DepartmentID as number,
    code: String(r.Code),
    name: String(r.Name),
    isActive: Boolean(r.IsActive),
  }));
  if (!includeInactive) {
    cache = list;
    cacheAt = now;
  } else {
    cache = list.filter((d) => d.isActive);
    cacheAt = now;
  }
  return includeInactive ? list : cache!;
}

export async function ensureDefaultDepartments() {
  const count = await queryOne("SELECT COUNT(*) AS c FROM Departments");
  if (count && count.c > 0) return;
  for (const d of DEFAULT_DEPARTMENTS) {
    await query("INSERT INTO Departments (Code, Name, IsActive) VALUES (?, ?, 1)", [d.code, d.name]);
  }
  invalidateDepartmentCache();
}

export async function backfillDepartmentCodes() {
  const depts = await loadDepartments(true);
  for (const d of depts) {
    const label = numericCode(d);
    for (const table of ["Users", "Jobs", "Events"] as const) {
      await query(`UPDATE ${table} SET Department = ? WHERE Department IN (?, ?, ?)`, [d.code, d.name, d.code, label]);
    }
  }
}

function matchDepartment(list: Department[], value?: string | null): Department | null {
  if (!value) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  const compact = raw.toUpperCase().replace(/\s+/g, "");
  const byCode = list.find((d) => d.code.toUpperCase() === compact);
  if (byCode) return byCode;
  const byNumeric = list.find((d) => numericCode(d).toUpperCase() === compact);
  if (byNumeric) return byNumeric;
  const numMatch = compact.match(/^0*(\d+)(?:-([A-Z]+))?$/);
  if (numMatch) {
    const byId = list.find((d) => d.id === Number(numMatch[1]));
    if (byId && (!numMatch[2] || numMatch[2] === byId.code.toUpperCase())) return byId;
  }
  const lower = raw.toLowerCase();
  const byName = list.find((d) => d.name.toLowerCase() === lower || lower.includes(d.name.toLowerCase()));
  if (byName) return byName;
  return null;
}

export async function findDepartment(value?: string | null): Promise<Department | null> {
  const list = await loadDepartments(true);
  return matchDepartment(list, value);
}

export async function canonicalDepartment(value?: string | null): Promise<string | null> {
  if (value == null || !String(value).trim()) return null;
  const d = await findDepartment(value);
  return d?.code ?? String(value).trim();
}

export async function formatDepartment(value?: string | null): Promise<string> {
  const d = await findDepartment(value);
  return d ? numericCode(d) : value?.trim() || "—";
}

/** Sync helpers for routes that already have a loaded catalog in memory. */
export function findDepartmentIn(list: Department[], value?: string | null): Department | null {
  return matchDepartment(list, value);
}

export function formatDepartmentIn(list: Department[], value?: string | null): string {
  const d = matchDepartment(list, value);
  return d ? numericCode(d) : value?.trim() || "—";
}

export function canonicalDepartmentIn(list: Department[], value?: string | null): string | null {
  if (value == null || !String(value).trim()) return null;
  return matchDepartment(list, value)?.code ?? String(value).trim();
}
