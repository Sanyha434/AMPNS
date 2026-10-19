"use client";

import { useState } from "react";
import { api, downloadFile } from "@/lib/api";
import { Card, DepartmentSelect, PageHead } from "@/components/ui";

const TYPES = [
  { id: "employment", label: "Alumni employment" },
  { id: "mentorship", label: "Mentorship programme" },
  { id: "events", label: "Event participation" },
];

export default function ReportsPage() {
  const [type, setType] = useState("employment");
  const [department, setDepartment] = useState("");
  const [data, setData] = useState<any>(null);

  async function generate() {
    const p = new URLSearchParams();
    if (department) p.set("department", department);
    try {
      const d = await api(`/api/reports/${type}?${p}`);
      setData(d);
    } catch {
      setData(null);
    }
  }

  async function exp(format: "csv" | "pdf") {
    const p = new URLSearchParams({ format });
    if (department) p.set("department", department);
    await downloadFile(`/api/reports/${type}/export?${p}`, `${type}-report.${format}`);
  }

  const rows: any[] = data?.rows || [];
  const headers = rows[0] ? Object.keys(rows[0]).slice(0, 8) : [];
  const bars = data?.summary?.byIndustry || data?.summary?.byDept || data?.summary?.byStatus;

  return (
    <>
      <PageHead
        kicker="Accreditation"
        title="Institutional reports"
        actions={
          <>
            <button className="btn ghost" onClick={() => exp("csv")} disabled={!data}>
              Export CSV
            </button>
            <button className="btn brass" onClick={() => exp("pdf")} disabled={!data}>
              Export PDF
            </button>
          </>
        }
      />
      <Card>
        <p>These extracts support HEC programme review: graduate employment outcomes, mentorship participation, and alumni event engagement.</p>
        <div className="filters">
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
          <DepartmentSelect value={department} onChange={setDepartment} allowEmpty />
          <button className="btn" onClick={generate}>
            Generate
          </button>
        </div>
        {bars && (
          <div style={{ marginBottom: 16 }}>
            {Object.entries(bars).map(([k, v]) => (
              <div className="bar-row" key={k}>
                <span>{k}</span>
                <span>
                  <i style={{ width: `${Math.min(100, Number(v) * 4)}%` }} />
                </span>
                <strong>{String(v)}</strong>
              </div>
            ))}
          </div>
        )}
        {rows.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                {headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 25).map((r, i) => (
                <tr key={i}>
                  {headers.map((h) => (
                    <td key={h}>{r[h] == null ? "" : String(r[h]).slice(0, 48)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
