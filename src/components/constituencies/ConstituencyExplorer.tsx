"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, MapPin, Users, BarChart3, ArrowRight, Filter, ArrowUpDown } from "lucide-react";
import { POLL_STATUS_LABELS, cn } from "@/lib/utils";
import { CONSTITUENCY_MAP_PATHS } from "@/lib/constituency-maps";

export interface ConstituencyCardItem {
  id: string;
  number: number;
  name: string;
  nameHi: string;
  district: string;
  districtHi: string;
  slug: string;
  category: string;
  candidateCount: number;
  voteCount: number;
  latestPoll: {
    id: string;
    status: string;
  } | null;
}

interface ConstituencyExplorerProps {
  constituencies: ConstituencyCardItem[];
  initialDistrict?: string;
}

const MAP_OUTLINE_COLORS = [
  "#2563EB", // Royal Blue
  "#EA580C", // Vibrant Orange
  "#059669", // Emerald Green
  "#7C3AED", // Violet Purple
  "#E11D48", // Crimson Rose
  "#0891B2", // Teal Cyan
  "#D97706", // Amber Gold
  "#4F46E5", // Deep Indigo
  "#16A34A", // Leaf Green
  "#DB2777", // Magenta Pink
  "#0284C7", // Sky Blue
  "#9333EA", // Rich Purple
];

export function ConstituencyExplorer({
  constituencies,
  initialDistrict = "ALL",
}: ConstituencyExplorerProps) {
  const [search, setSearch] = useState("");
  const [district, setDistrict] = useState(initialDistrict);
  const [sortBy, setSortBy] = useState<"number" | "alpha" | "votes">("number");

  const districts = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of constituencies) {
      if (!map.has(c.district)) map.set(c.district, c.districtHi);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [constituencies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = constituencies.filter((c) => {
      if (district !== "ALL" && c.district !== district) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.nameHi.toLowerCase().includes(q) ||
        c.district.toLowerCase().includes(q) ||
        c.districtHi.toLowerCase().includes(q) ||
        String(c.number) === q
      );
    });

    list = [...list];
    if (sortBy === "alpha") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "votes") {
      list.sort((a, b) => b.voteCount - a.voteCount || a.number - b.number);
    } else {
      list.sort((a, b) => a.number - b.number);
    }
    return list;
  }, [constituencies, search, district, sortBy]);

  return (
    <div className="space-y-6">
      {/* Filter Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="विधानसभा नाम, जिला या सीट नंबर खोजें (जैसे: करसोग, मंडी, Shimla, 26)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="relative md:col-span-3">
            <Filter className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              aria-label="Filter by district"
              className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-8 text-sm font-medium text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="ALL">सभी 12 जिले (All Districts)</option>
              {districts.map(([en, hi]) => (
                <option key={en} value={en}>
                  {hi} ({en})
                </option>
              ))}
            </select>
          </div>

          <div className="relative md:col-span-3">
            <ArrowUpDown className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "number" | "alpha" | "votes")}
              aria-label="Sort constituencies"
              className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-8 text-sm font-medium text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="number">सीट संख्या के अनुसार (1–68)</option>
              <option value="alpha">वर्णानुक्रम (A–Z)</option>
              <option value="votes">सर्वाधिक वोट के अनुसार</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span>
            दिखाए जा रहे हैं: <strong className="text-slate-900">{filtered.length}</strong> /{" "}
            {constituencies.length} विधानसभा क्षेत्र
          </span>
          {(search || district !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDistrict("ALL");
              }}
              className="font-semibold text-blue-600 hover:underline"
            >
              फ़िल्टर रीसेट करें
            </button>
          )}
        </div>
      </div>

      {/* Constituencies Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-700">
            कोई विधानसभा क्षेत्र नहीं मिला।
          </p>
          <p className="mt-1 text-sm text-slate-500">
            कृपया खोज शब्द बदलें या जिला फ़िल्टर हटाएं।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((c) => {
            const pollStatus = c.latestPoll?.status ?? "DRAFT";
            const statusMeta = POLL_STATUS_LABELS[pollStatus] ?? POLL_STATUS_LABELS.DRAFT;
            const mapPath = CONSTITUENCY_MAP_PATHS[c.number];
            const outlineColor = MAP_OUTLINE_COLORS[(c.number * 7 + 3) % MAP_OUTLINE_COLORS.length];

            return (
              <Link
                key={c.id}
                href={`/constituency/${c.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-400 hover:shadow-xl"
              >
                <div>
                  {/* Constituency Map Outline + Overlaid Large Constituency Name */}
                  <div className="relative h-44 w-full overflow-hidden rounded-xl border border-slate-100 bg-slate-50/40 p-3 transition-colors group-hover:border-slate-200 group-hover:bg-slate-50/70">
                    {/* Top Row: Constituency Number & Poll Status */}
                    <div className="relative z-20 flex items-center justify-between gap-2">
                      <span className="inline-flex h-7 min-w-8 items-center justify-center rounded-lg bg-[#0B1B3B] px-2 text-xs font-extrabold tracking-tight text-white shadow-sm">
                        #{c.number}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold",
                          statusMeta.color
                        )}
                      >
                        {statusMeta.hi}
                      </span>
                    </div>

                    {/* SVG Map Outline of the Constituency (Different Color per Map, Crisp Outline Only) */}
                    {mapPath && (
                      <svg
                        viewBox="0 0 240 150"
                        className="pointer-events-none absolute inset-0 h-full w-full p-2.5 transition-transform duration-500 group-hover:scale-105"
                        preserveAspectRatio="xMidYMid meet"
                        aria-hidden="true"
                      >
                        <path
                          d={mapPath}
                          fill="none"
                          stroke={outlineColor}
                          strokeWidth="2.4"
                          strokeLinejoin="round"
                          strokeLinecap="round"
                          className="opacity-90 transition-all duration-300 group-hover:opacity-100"
                        />
                      </svg>
                    )}

                    {/* Large, Clean Constituency Name Centered on Top of the Map (No Blur Box) */}
                    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-3 pt-4 text-center">
                      <h3 className="text-2xl font-black tracking-tight text-[#0B1B3B] transition-colors group-hover:text-blue-700 sm:text-[26px] leading-tight">
                        {c.nameHi}
                      </h3>
                      <p className="mt-0.5 text-[11px] font-extrabold uppercase tracking-widest text-slate-600">
                        {c.name}
                      </p>
                    </div>
                  </div>

                  {/* District Info */}
                  <div className="mt-3 flex items-center justify-between gap-1.5 px-1 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                      <span>
                        जिला: <strong className="font-bold text-slate-800">{c.districtHi}</strong>{" "}
                        <span className="text-slate-400">({c.district})</span>
                      </span>
                    </div>
                  </div>

                  {/* Stats Row */}
                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-slate-400" />
                      <div>
                        <p className="font-extrabold text-slate-900">{c.candidateCount}</p>
                        <p className="text-[10px] font-medium text-slate-500">उम्मीदवार</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-blue-500" />
                      <div>
                        <p className="font-extrabold text-slate-900">{c.voteCount.toLocaleString("en-IN")}</p>
                        <p className="text-[10px] font-medium text-slate-500">वैध वोट</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-50 px-3.5 py-2.5 text-xs font-extrabold text-blue-700 transition-colors group-hover:bg-[#0B1B3B] group-hover:text-white">
                  पोल देखें / वोट करें
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
