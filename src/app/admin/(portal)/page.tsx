import React from "react";
import Link from "next/link";
import {
  MapPin,
  Users,
  BarChart3,
  UserPlus,
  Clock,
  CheckCircle2,
  XCircle,
  Vote,
  Lock,
  ShieldAlert,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatISTDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [
    totalConstituencies,
    totalCandidates,
    totalValidVotes,
    totalSuggestionsAgg,
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    activePolls,
    closedPolls,
    duplicateAgg,
    recentLogs,
  ] = await Promise.all([
    prisma.constituency.count(),
    prisma.candidate.count({ where: { isArchived: false } }),
    prisma.vote.count({ where: { isDemo: false } }),
    prisma.candidateSuggestion.aggregate({ _sum: { uniqueRequestCount: true } }),
    prisma.candidateSuggestion.count({
      where: { status: { in: ["PENDING", "VERIFICATION_REQUESTED"] } },
    }),
    prisma.candidateSuggestion.count({ where: { status: "APPROVED" } }),
    prisma.candidateSuggestion.count({ where: { status: "REJECTED" } }),
    prisma.poll.count({ where: { status: "ACTIVE", isDemo: false } }),
    prisma.poll.count({ where: { status: "CLOSED", isDemo: false } }),
    prisma.deviceVotingRecord.aggregate({
      where: { isDemo: false },
      _sum: { duplicateAttempts: true },
    }),
    prisma.adminActivityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { adminUser: { select: { name: true, email: true } } },
    }),
  ]);

  const cards = [
    { label: "Total Constituencies", value: totalConstituencies, icon: MapPin, color: "text-blue-600 bg-blue-50", href: "/admin/constituencies" },
    { label: "Total Candidates", value: totalCandidates, icon: Users, color: "text-indigo-600 bg-indigo-50", href: "/admin/candidates" },
    { label: "Total Valid Votes", value: totalValidVotes, icon: BarChart3, color: "text-emerald-600 bg-emerald-50", href: "/admin/analytics" },
    { label: "Total Candidate Suggestions", value: totalSuggestionsAgg._sum.uniqueRequestCount ?? 0, icon: UserPlus, color: "text-sky-600 bg-sky-50", href: "/admin/candidate-requests" },
    { label: "Pending Candidate Requests", value: pendingRequests, icon: Clock, color: "text-amber-600 bg-amber-50", href: "/admin/candidate-requests" },
    { label: "Approved Requests", value: approvedRequests, icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50", href: "/admin/candidate-requests" },
    { label: "Rejected Requests", value: rejectedRequests, icon: XCircle, color: "text-rose-600 bg-rose-50", href: "/admin/candidate-requests" },
    { label: "Active Polls", value: activePolls, icon: Vote, color: "text-blue-600 bg-blue-50", href: "/admin/polls" },
    { label: "Closed Polls", value: closedPolls, icon: Lock, color: "text-slate-600 bg-slate-100", href: "/admin/polls" },
    { label: "Blocked Duplicate Attempts", value: duplicateAgg._sum.duplicateAttempts ?? 0, icon: ShieldAlert, color: "text-orange-600 bg-orange-50", href: "/admin/device-records" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1B3B]">Admin Dashboard Overview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Real-time PostgreSQL metrics across all 68 Himachal Pradesh Assembly constituencies.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">{card.label}</span>
              <span className={`rounded-xl p-2 ${card.color}`}>
                <card.icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-[#0B1B3B]">
              {card.value.toLocaleString("en-IN")}
            </p>
          </Link>
        ))}
      </div>

      {/* Quick Actions & Recent Audit Trail */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-extrabold text-[#0B1B3B]">Quick Actions</h2>
          <div className="mt-4 space-y-2.5">
            <Link
              href="/admin/candidates"
              className="block rounded-xl bg-[#0B1B3B] px-4 py-2.5 text-center text-xs font-bold text-white hover:bg-blue-700"
            >
              + Add / Manage Candidates
            </Link>
            <Link
              href="/admin/candidate-requests"
              className="block rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              Review Pending Suggestions ({pendingRequests})
            </Link>
            <Link
              href="/admin/polls"
              className="block rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              Manage 68 Constituency Polls
            </Link>
            <Link
              href="/admin/reports"
              className="block rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              Export CSV / PDF Reports
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#0B1B3B]">Recent Admin Activity Logs</h2>
            <Link href="/admin/activity-logs" className="text-xs font-bold text-blue-600 hover:underline">
              View All
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className="pb-2 font-semibold">Action</th>
                  <th className="pb-2 font-semibold">Admin</th>
                  <th className="pb-2 font-semibold">Entity</th>
                  <th className="pb-2 font-semibold">Time (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400">
                      No activity logged yet.
                    </td>
                  </tr>
                ) : (
                  recentLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 font-bold text-slate-800">{log.action}</td>
                      <td className="py-2.5 text-slate-600">{log.adminUser?.name ?? "System"}</td>
                      <td className="py-2.5 text-slate-500">{log.entityType}</td>
                      <td className="py-2.5 text-slate-500">{formatISTDateTime(log.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
