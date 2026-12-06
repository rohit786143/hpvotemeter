"use client";

import React, { useEffect, useState } from "react";
import { FileSpreadsheet, FileText, Download } from "lucide-react";

interface ConstituencyOption {
  id: string;
  number: number;
  name: string;
}

export default function AdminReportsPage() {
  const [constituencies, setConstituencies] = useState<ConstituencyOption[]>([]);
  const [constituencyId, setConstituencyId] = useState("");

  useEffect(() => {
    fetch("/api/admin/constituencies")
      .then((r) => r.json())
      .then((d) => setConstituencies(d.constituencies || []));
  }, []);

  function buildUrl(type: string, format: "csv" | "pdf") {
    const params = new URLSearchParams({ type, format });
    if (constituencyId) params.set("constituencyId", constituencyId);
    return `/api/admin/reports/export?${params.toString()}`;
  }

  const reportCards = [
    {
      type: "constituencies",
      title: "68 Constituencies Participation Report",
      desc: "Constituency-wise valid public votes, listed candidate counts, poll statuses, and suggestion groups.",
    },
    {
      type: "candidates",
      title: "Candidate Poll Results Report",
      desc: "Candidate-wise valid vote totals, political party, status labels, and publication state.",
    },
    {
      type: "suggestions",
      title: "Candidate Suggestions Report",
      desc: "All grouped public candidate suggestions with unique request counts, status, and timestamps.",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1B3B]">Reports & Data Export</h1>
        <p className="text-sm text-slate-500">
          Export verified database reports in CSV or PDF format. Demo records and rejected duplicates are automatically excluded.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <label className="block text-xs font-bold text-slate-700">
          Filter by Constituency (Optional — leave blank for all 68 seats)
        </label>
        <select
          value={constituencyId}
          onChange={(e) => setConstituencyId(e.target.value)}
          className="mt-2 w-full max-w-md rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
        >
          <option value="">All 68 Constituencies</option>
          {constituencies.map((c) => (
            <option key={c.id} value={c.id}>
              #{c.number} {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {reportCards.map((r) => (
          <div
            key={r.type}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div>
              <h2 className="text-base font-extrabold text-[#0B1B3B]">{r.title}</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{r.desc}</p>
            </div>
            <div className="mt-5 flex gap-2.5">
              <a
                href={buildUrl(r.type, "csv")}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <FileSpreadsheet className="h-4 w-4" />
                CSV
              </a>
              <a
                href={buildUrl(r.type, "pdf")}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B1B3B] px-3 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
              >
                <FileText className="h-4 w-4" />
                PDF
              </a>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Download className="h-4 w-4" />
        Every report export is recorded in the Admin Activity Logs.
      </div>
    </div>
  );
}
