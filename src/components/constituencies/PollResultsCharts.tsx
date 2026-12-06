"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import { BarChart3, PieChart as PieChartIcon, Trophy, Info } from "lucide-react";

export interface PollResultCandidate {
  id: string;
  slug: string;
  fullName: string;
  fullNameHi: string | null;
  partyName: string;
  partyShortCode: string;
  partyColor: string;
  photoUrl: string | null;
  votes: number;
  percentage: number;
}

interface PollResultsChartsProps {
  candidates: PollResultCandidate[];
  totalValidVotes: number;
  pollEndTimeFormatted: string;
  lastUpdatedFormatted: string;
}

export function PollResultsCharts({
  candidates,
  totalValidVotes,
  pollEndTimeFormatted,
  lastUpdatedFormatted,
}: PollResultsChartsProps) {
  const ranked = [...candidates].sort(
    (a, b) => b.votes - a.votes || a.fullName.localeCompare(b.fullName)
  );

  const chartData = ranked.map((c) => ({
    name: c.fullNameHi || c.fullName,
    party: c.partyShortCode,
    votes: c.votes,
    percentage: c.percentage,
    color: c.partyColor || "#2563EB",
  }));

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            <BarChart3 className="h-3.5 w-3.5" />
            लाइव अनौपचारिक ओपिनियन पोल परिणाम
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-[#0B1B3B]">
            Live Opinion Poll Statistics
          </h2>
        </div>

        <div className="flex flex-wrap gap-3 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
            <p className="text-slate-500">कुल वैध वोट (Total Valid Votes)</p>
            <p className="mt-0.5 text-lg font-extrabold text-[#0B1B3B]">
              {totalValidVotes.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
            <p className="text-slate-500">पोल समाप्ति (Closes)</p>
            <p className="mt-0.5 font-bold text-slate-800">{pollEndTimeFormatted}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
            <p className="text-slate-500">अंतिम अपडेट (Updated)</p>
            <p className="mt-0.5 font-bold text-slate-800">{lastUpdatedFormatted}</p>
          </div>
        </div>
      </div>

      {totalValidVotes === 0 ? (
        <div className="my-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center">
          <BarChart3 className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 text-lg font-bold text-slate-800">
            अभी तक कोई वोट दर्ज नहीं हुआ है।
          </p>
          <p className="mt-1 text-sm text-slate-500">
            ऊपर दिए गए उम्मीदवारों में से अपनी पसंद चुनकर इस विधानसभा क्षेत्र का पहला वोट दर्ज करें।
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {/* Candidate Ranking List */}
          <div className="space-y-3">
            {ranked.map((c, idx) => (
              <div
                key={c.id}
                className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-blue-200"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold ${
                        idx === 0
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {idx === 0 ? <Trophy className="h-3.5 w-3.5" /> : `#${idx + 1}`}
                    </span>
                    {c.photoUrl ? (
                      <img
                        src={c.photoUrl}
                        alt={c.fullName}
                        className="h-10 w-10 rounded-full object-cover ring-2 ring-white"
                      />
                    ) : (
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: c.partyColor }}
                      >
                        {c.fullName
                          .split(" ")
                          .map((w) => w[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-bold text-slate-900">
                        {c.fullNameHi || c.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {c.partyName} ({c.partyShortCode})
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-extrabold text-[#0B1B3B]">
                      {c.percentage}%
                    </p>
                    <p className="text-xs font-medium text-slate-500">
                      {c.votes.toLocaleString("en-IN")} वैध वोट
                    </p>
                  </div>
                </div>
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(c.percentage, c.votes > 0 ? 2 : 0)}%`,
                      backgroundColor: c.partyColor || "#2563EB",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Recharts Bar & Donut Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
                <BarChart3 className="h-4 w-4 text-blue-600" />
                वोट तुलना (Horizontal Bar Chart)
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={110}
                      tick={{ fontSize: 12, fill: "#334155" }}
                    />
                    <Tooltip
                      formatter={(value) => [`${value} वोट`, "वैध वोट"]}
                      contentStyle={{ borderRadius: "12px", borderColor: "#e2e8f0" }}
                    />
                    <Bar dataKey="votes" radius={[0, 8, 8, 0]} barSize={22}>
                      {chartData.map((entry, index) => (
                        <Cell key={`bar-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
                <PieChartIcon className="h-4 w-4 text-orange-500" />
                वोट शेयर प्रतिशत (Donut Chart)
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="votes"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={92}
                      paddingAngle={3}
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`pie-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, _name, props) => [
                        `${value} वोट (${props?.payload?.percentage ?? 0}%)`,
                        props?.payload?.name ?? "",
                      ]}
                      contentStyle={{ borderRadius: "12px", borderColor: "#e2e8f0" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Unofficial Opinion Poll Label */}
      <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-amber-50/80 p-3.5 text-xs text-amber-900 border border-amber-200/70">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          ये आंकड़े केवल Vote Meter पर प्राप्त <strong>अनौपचारिक ऑनलाइन जनमत (Unofficial Online Public Opinion)</strong> को दर्शाते हैं। इन्हें निर्वाचन आयोग का आधिकारिक परिणाम या सभी मतदाताओं का प्रतिनिधि सर्वेक्षण नहीं माना जाना चाहिए।
        </p>
      </div>
    </section>
  );
}
