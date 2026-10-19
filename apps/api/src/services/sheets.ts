import { config } from "../config";
import { canonicalDepartmentIn, loadDepartments, type Department } from "../lib/departments";

const CACHE_TTL_MS = 60_000;

export type SheetRecord = {
  registrationNumber: string;
  fullName: string;
  email: string;
  programId: string;
  programName: string;
  department: string;
  status: string;
  role: "alumni" | "student";
};

type Cache = { at: number; rows: SheetRecord[] };

let cache: Cache | null = null;

function normalizeHeader(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function cell(headers: string[], row: string[], match: (header: string) => boolean) {
  const i = headers.findIndex(match);
  return i >= 0 ? (row[i] || "").trim() : "";
}

function programToDepartment(catalog: Department[], programName: string, programId?: string) {
  const id = String(programId || "").trim();
  if (/^\d+$/.test(id)) {
    const byId = catalog.find((d) => d.id === Number(id));
    if (byId) return byId.code;
  }
  return canonicalDepartmentIn(catalog, programName) || programName;
}

export function statusToRole(status: string): "alumni" | "student" {
  const s = status.toLowerCase();
  if (/\b(not completed|in progress|enrolled|student)\b/.test(s)) return "student";
  if (/\b(completed|graduat|alumni|yes|true)\b/.test(s) || s === "1") return "alumni";
  return "student";
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  const s = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQuotes) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (c === "\n") {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else if (c !== "\r") {
      cell += c;
    }
  }
  if (cell.length || row.length) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v));
}

function toRecord(headers: string[], row: string[], catalog: Department[]): SheetRecord | null {
  const registrationNumber = cell(
    headers,
    row,
    (h) => h === "registration number" || h === "reg no" || h === "regno" || h === "university id" || h.includes("registration")
  );
  if (!registrationNumber) return null;
  const fullName = cell(headers, row, (h) => h === "full name" || h === "name");
  const email = cell(headers, row, (h) => h.includes("email"));
  const programId = cell(headers, row, (h) => h === "program id" || (h.includes("program") && h.includes("id")));
  const programName = cell(headers, row, (h) => h === "program name" || (h.includes("program") && !h.includes("id")));
  const status = cell(headers, row, (h) => h === "status" || h.includes("degree completed") || h.includes("completed"));
  return {
    registrationNumber,
    fullName,
    email,
    programId,
    programName,
    department: programToDepartment(catalog, programName, programId),
    status,
    role: statusToRole(status),
  };
}

async function fetchCsv(url: string) {
  const res = await fetch(url, {
    headers: {
      Accept: "text/csv,text/plain,*/*",
      "User-Agent": "AMS/1.0 (university records lookup)",
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`Sheet fetch failed (${res.status})`);
  const text = await res.text();
  if (!text.trim() || text.trimStart().startsWith("<") || text.includes("google.visualization.Query.setResponse")) {
    throw new Error("Sheet fetch returned an unexpected response");
  }
  return text;
}

async function loadRows(): Promise<SheetRecord[]> {
  const now = Date.now();
  if (cache && now - cache.at < CACHE_TTL_MS) return cache.rows;

  const id = config.googleSheetId;
  const urls = [
    `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv`,
    `https://docs.google.com/spreadsheets/d/${id}/export?format=csv`,
  ];
  const catalog = await loadDepartments(true);

  let lastError: unknown;
  for (const url of urls) {
    try {
      const csv = await fetchCsv(url);
      const table = parseCsv(csv);
      if (table.length < 2) throw new Error("Sheet has no data rows");
      const headers = table[0].map(normalizeHeader);
      const rows = table
        .slice(1)
        .map((row) => toRecord(headers, row, catalog))
        .filter((row): row is SheetRecord => Boolean(row));
      cache = { at: now, rows };
      return rows;
    } catch (err) {
      lastError = err;
    }
  }

  if (cache) return cache.rows;
  throw lastError instanceof Error ? lastError : new Error("Could not load university records");
}

export async function lookupByRegistrationNumber(registrationNumber: string): Promise<SheetRecord | null> {
  const key = registrationNumber.trim().toLowerCase();
  if (!key) return null;
  const rows = await loadRows();
  return rows.find((row) => row.registrationNumber.toLowerCase() === key) ?? null;
}
