export type Department = {
  id: number;
  code: string;
  name: string;
  label?: string;
};

/** Fallback until /api/departments responds (matches DB seed defaults). */
const DEFAULT_DEPARTMENTS: Department[] = [
  { id: 1, code: "CS", name: "Computer Science" },
  { id: 2, code: "IT", name: "Information Technology" },
  { id: 3, code: "SE", name: "Software Engineering" },
  { id: 4, code: "EE", name: "Electrical Engineering" },
  { id: 5, code: "BA", name: "Business Administration" },
  { id: 6, code: "ENG", name: "English" },
  { id: 7, code: "MATH", name: "Mathematics" },
];

/** @deprecated Prefer getDepartments() — kept for any static imports during migration. */
export const DEPARTMENTS = DEFAULT_DEPARTMENTS;

let catalog: Department[] = DEFAULT_DEPARTMENTS.slice();
const listeners = new Set<() => void>();

function notify() {
  for (const fn of listeners) fn();
}

export function getDepartments(): Department[] {
  return catalog;
}

export function setDepartmentCatalog(list: Department[]) {
  if (!list.length) return;
  catalog = list.map((d) => ({
    id: d.id,
    code: d.code,
    name: d.name,
    label: d.label || `${numericCode(d)} · ${d.name}`,
  }));
  notify();
}

export function subscribeDepartments(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function numericCode(d: Department) {
  return `${String(d.id).padStart(2, "0")}-${d.code}`;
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
  if (/\b(computer\s*science|bscs|bs[-\s]?cs)\b/i.test(raw)) return list.find((d) => d.code === "CS") || null;
  if (/\b(information technology|\bit\b|bs-?it|bsit)\b/i.test(raw)) return list.find((d) => d.code === "IT") || null;
  if (/\b(software|bs-?se|bsse)\b/i.test(raw)) return list.find((d) => d.code === "SE") || null;
  if (/\b(electrical|bsee|bs-?ee)\b/i.test(raw)) return list.find((d) => d.code === "EE") || null;
  if (/\b(business|bba|bsba)\b/i.test(raw)) return list.find((d) => d.code === "BA") || null;
  if (/\benglish\b/i.test(raw)) return list.find((d) => d.code === "ENG") || null;
  if (/\bmath/i.test(raw)) return list.find((d) => d.code === "MATH") || null;
  if (/\b(bs-?e|bseng|engineering)\b/i.test(raw)) return list.find((d) => d.code === "SE") || null;
  return null;
}

export function findDepartment(value?: string | null): Department | null {
  return matchDepartment(catalog, value);
}

export function canonicalDepartment(value?: string | null): string | null {
  if (value == null || !String(value).trim()) return null;
  return findDepartment(value)?.code ?? String(value).trim();
}

export function formatDepartment(value?: string | null): string {
  const d = findDepartment(value);
  return d ? numericCode(d) : value?.trim() || "—";
}
