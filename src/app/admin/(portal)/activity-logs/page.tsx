"use client";

import React, { useEffect, useState } from "react";
import { formatISTDateTime } from "@/lib/utils";

interface ActivityLogRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  details: unknown;
  ipAddress: string | null;
  createdAt: string;
  adminUser: { name: string; email: string; role: { code: string } } | null;
}

export default function AdminActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLogRow[]>([]);
  const [entityType, setEntityType] = useState("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/activity-logs?entityType=${entityType}`)
      .then((r) => r.json())
      .then((d) => {
        setLogs(d.logs || []);
        setLoading(false);
      });
  }, [entityType]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1B3B]">Admin Activity Logs</h1>
          <p className="text-sm text-slate-500">
            Immutable audit trail of admin logins, candidate changes, suggestion approvals, device record views, and report exports.
          </p>
        </div>

        <select
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
        >
          <option value="ALL">All Categories</option>
          <option value="ADMIN_AUTH">Admin Auth</option>
          <option value="CANDIDATE">Candidates</option>
          <option value="CANDIDATE_SUGGESTION">Candidate Suggestions</option>
          <option value="POLL">Polls</option>
          <option value="DEVICE_VOTING_RECORD">Device Records Access</option>
          <option value="REPORT">Report Exports</option>
          <option value="SETTINGS">Settings</option>
          <option value="CONTACT_INQUIRY">Contact Inquiries</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Timestamp (IST)</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Admin</th>
                <th className="px-4 py-3 font-semibold">Entity</th>
                <th className="px-4 py-3 font-semibold">IP</th>
                <th className="px-4 py-3 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Loading audit logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No activity logs recorded for this filter.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                      {formatISTDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#0B1B3B]">{log.action}</td>
                    <td className="px-4 py-3">
                      {log.adminUser ? (
                        <div>
                          <p className="font-semibold text-slate-800">{log.adminUser.name}</p>
                          <p className="text-[10px] text-slate-400">{log.adminUser.role.code}</p>
                        </div>
                      ) : (
                        <span className="text-slate-400">Public / System</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{log.entityType}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">{log.ipAddress ?? "—"}</td>
                    <td className="px-4 py-3 max-w-xs truncate font-mono text-[10px] text-slate-500">
                      {log.details ? JSON.stringify(log.details) : "—"}
                    </td>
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
