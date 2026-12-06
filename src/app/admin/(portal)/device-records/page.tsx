"use client";

import React, { useEffect, useState } from "react";
import { Search, ShieldCheck, Fingerprint } from "lucide-react";
import { formatISTDate, formatISTTime } from "@/lib/utils";

interface DeviceRecordRow {
  id: string;
  maskedDeviceId: string;
  deviceRefPrefix: string;
  status: string;
  duplicateAttempts: number;
  votedAt: string;
  constituency: { id: string; number: number; name: string; district: string };
  poll: { id: string; title: string; status: string };
  candidate: { id: string; fullName: string };
}

export default function AdminDeviceRecordsPage() {
  const [records, setRecords] = useState<DeviceRecordRow[]>([]);
  const [deviceSearch, setDeviceSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (deviceSearch.trim()) params.set("device", deviceSearch.trim());
    if (statusFilter !== "ALL") params.set("status", statusFilter);

    const res = await fetch(`/api/admin/device-records?${params.toString()}`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Access denied");
      setRecords([]);
    } else {
      setRecords(data.records || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1B3B]">Device Voting Records</h1>
          <p className="text-sm text-slate-500">
            Privacy-masked HMAC device references. Search a device reference to see all constituencies it voted in. Every admin access is audit-logged.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <span>
          Raw device identifiers are never stored or exposed. Only keyed HMAC hashes and masked references (`VM-XXXXXX-****-YYYY`) are retained for duplicate-vote enforcement.
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={deviceSearch}
            onChange={(e) => setDeviceSearch(e.target.value)}
            placeholder="Search masked device ID or hash prefix..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
        >
          <option value="ALL">All Statuses</option>
          <option value="VALID">Valid</option>
          <option value="DUPLICATE_REJECTED">Duplicate Rejected</option>
          <option value="SUSPICIOUS">Suspicious</option>
        </select>
        <button
          type="button"
          onClick={load}
          className="rounded-xl bg-[#0B1B3B] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
        >
          Search
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-bold text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Masked Device ID</th>
                <th className="px-4 py-3 font-semibold">Hash Ref</th>
                <th className="px-4 py-3 font-semibold">Constituency</th>
                <th className="px-4 py-3 font-semibold">Candidate Selected</th>
                <th className="px-4 py-3 font-semibold">Date / Time (IST)</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Duplicate Attempts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Loading device records...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No device voting records found.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-[#0B1B3B]">
                      <button
                        type="button"
                        onClick={() => {
                          setDeviceSearch(r.deviceRefPrefix);
                        }}
                        className="inline-flex items-center gap-1.5 hover:text-blue-600"
                        title="Click to filter by this device reference"
                      >
                        <Fingerprint className="h-3.5 w-3.5 text-blue-600" />
                        {r.maskedDeviceId}
                      </button>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                      {r.deviceRefPrefix}…
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      #{r.constituency.number} {r.constituency.name}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{r.candidate.fullName}</td>
                    <td className="px-4 py-3 text-[11px] text-slate-500">
                      <div>{formatISTDate(r.votedAt)}</div>
                      <div>{formatISTTime(r.votedAt)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-orange-600">{r.duplicateAttempts}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
