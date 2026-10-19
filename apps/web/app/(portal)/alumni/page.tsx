"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Card, DepartmentSelect, Empty, INDUSTRIES, PageHead } from "@/components/ui";
import { formatDepartment } from "@/lib/departments";

export default function AlumniDirectoryPage() {
  const [q, setQ] = useState("");
  const [department, setDepartment] = useState("");
  const [industry, setIndustry] = useState("");
  const [rows, setRows] = useState<any[]>([]);

  function load() {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (department) p.set("department", department);
    if (industry) p.set("industry", industry);
    api<{ alumni: any[] }>(`/api/profiles?${p.toString()}`).then((d) => setRows(d.alumni)).catch(() => setRows([]));
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <>
      <PageHead kicker="Directory" title="Alumni of USP" />
      <div className="filters">
        <input placeholder="Search name, company, title" value={q} onChange={(e) => setQ(e.target.value)} />
        <DepartmentSelect value={department} onChange={setDepartment} allowEmpty />
        <select value={industry} onChange={(e) => setIndustry(e.target.value)}>
          <option value="">All industries</option>
          {INDUSTRIES.map((d) => <option key={d}>{d}</option>)}
        </select>
        <button className="btn" onClick={load}>Filter</button>
      </div>
      {rows.length === 0 ? (
        <Empty title="No alumni match these filters" text="Try clearing department or industry." />
      ) : (
        <div className="grid cards">
          {rows.map((a) => (
            <Link key={a.UserID} href={`/alumni/${a.UserID}`}>
              <Card>
                <p className="kicker">{formatDepartment(a.Department)}</p>
                <h2>{a.FullName}</h2>
                <p>
                  {a.JobTitle} {a.Company ? `· ${a.Company}` : ""}
                </p>
                {a.MentorBadge ? <span className="chip">Open to mentor</span> : null}
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
