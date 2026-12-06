"use client";

import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";
import { BarChart3, ShieldAlert, CheckCircle2, FlaskConical } from "lucide-react";

interface AnalyticsData {
  summary: {
    validPublicVotes: number;
    rejectedDuplicateAttempts: number;
    suspiciousSubmissions: number;
    demoRecordsSeparate: number;
  };
  districtParticipation: Array<{ district: string; constituencies: number; votes: number }>;
  constituencyParticipation: Array<{
    id: string;
    number: number;
    name: string;
    district: string;
    votes: number;
    candidates: number;
    suggestions: number;
  }>;
  dailyActivity: Array<{ date: string; votes: number }>;
  candidateDistribution: Array<{
    candidateId: string;
    fullName: string;
    constituency: string;
    party: string;
    votes: number;
  }>;
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/analytics")
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      });
  }, []);

  if (loading || !data) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading real-time analytics...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1B3B]">Voting Analytics</h1>
        <p className="text-sm text-slate-500">
          Real PostgreSQL figures separating valid public votes, rejected duplicates, suspicious attempts, and demo records.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-xs font-bold text-slate-500">Valid Public Votes</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0B1B3B]">
            {data.summary.validPublicVotes.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-orange-500">
            <span className="text-xs font-bold text-slate-500">Rejected Duplicate Attempts</span>
            <ShieldAlert className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0B1B3B]">
            {data.summary.rejectedDuplicateAttempts.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-rose-500">
            <span className="text-xs font-bold text-slate-500">Suspicious Submissions</span>
            <BarChart3 className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0B1B3B]">
            {data.summary.suspiciousSubmissions.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-amber-600">
            <span className="text-xs font-bold text-slate-500">Demo Records (Isolated)</span>
            <FlaskConical className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0B1B3B]">
            {data.summary.demoRecordsSeparate.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-extrabold text-[#0B1B3B]">
            District-wise Valid Participation (12 Districts)
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.districtParticipation}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="district" tick={{ fontSize: 10 }} angle={-25} textAnchor="end" height={60} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="votes" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-extrabold text-[#0B1B3B]">Daily Voting Activity (IST)</h2>
          <div className="h-72">
            {data.dailyActivity.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No valid public votes recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.dailyActivity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="votes" stroke="#F97316" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Top Constituencies Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-extrabold text-[#0B1B3B]">
          Constituency Participation Breakdown (Top 15)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Constituency</th>
                <th className="px-3 py-2">District</th>
                <th className="px-3 py-2">Candidates</th>
                <th className="px-3 py-2">Valid Votes</th>
                <th className="px-3 py-2">Suggestions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.constituencyParticipation.slice(0, 15).map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2 font-bold">{c.number}</td>
                  <td className="px-3 py-2 font-semibold">{c.name}</td>
                  <td className="px-3 py-2 text-slate-600">{c.district}</td>
                  <td className="px-3 py-2">{c.candidates}</td>
                  <td className="px-3 py-2 font-bold text-blue-700">{c.votes}</td>
                  <td className="px-3 py-2">{c.suggestions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
