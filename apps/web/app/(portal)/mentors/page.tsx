"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Card, DepartmentSelect, Empty, INDUSTRIES, PageHead } from "@/components/ui";
import { formatDepartment } from "@/lib/departments";

export default function MentorsPage() {
  const [department, setDepartment] = useState("");
  const [industry, setIndustry] = useState("");
  const [gradYear, setGradYear] = useState("");
  const [mentors, setMentors] = useState<any[]>([]);

  function load() {
    const p = new URLSearchParams();
    if (department) p.set("department", department);
    if (industry) p.set("industry", industry);
    if (gradYear) p.set("gradYear", gradYear);
    api<{ mentors: any[] }>(`/api/mentorships/directory?${p}`).then((d) => setMentors(d.mentors)).catch(() => setMentors([]));
  }
  useEffect(() => {
    load();
  }, []);

  return (
    <>
      <PageHead kicker="Alumni–Student Bridge" title="Find a mentor" />
      <div className="filters">
        <DepartmentSelect value={department} onChange={setDepartment} allowEmpty emptyLabel="Department" />
        <select value={industry} onChange={(e) => setIndustry(e.target.value)}>
          <option value="">Industry</option>
          {INDUSTRIES.map((d) => <option key={d}>{d}</option>)}
        </select>
        <input placeholder="Graduation year" value={gradYear} onChange={(e) => setGradYear(e.target.value)} />
        <button className="btn" onClick={load}>
          Filter
        </button>
      </div>
      {mentors.length === 0 ? (
        <Empty title="No mentors match filters" text="Alumni must enable Open to mentor on their profile to appear here." />
      ) : (
        <div className="grid cards">
          {mentors.map((m) => (
            <Link key={m.UserID} href={`/mentors/${m.UserID}`}>
              <Card>
                <p className="kicker">{m.Industry}</p>
                <h2>{m.FullName}</h2>
                <p>
                  {m.JobTitle} · {m.Company}
                </p>
                <p className="tiny muted">
                  {formatDepartment(m.Department)} · Class of {m.GradYear} · {m.ActiveLoad} current requests
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
