"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, ArrowRight, Radio, BarChart3 } from "lucide-react";
import { HP_DISTRICT_SHAPES } from "@/lib/hp-district-map";
import type { LiveElectionSummary, DistrictLiveSummary } from "@/lib/queries";
import { cn } from "@/lib/utils";

const PARTY_META: Record<
  "BJP" | "INC" | "AAP" | "OTH",
  { labelHi: string; colorHex: string; fillHex: string; logoUrl: string | null }
> = {
  BJP: {
    labelHi: "भाजपा (BJP)",
    colorHex: "#F97316",
    fillHex: "#FDBA74",
    logoUrl: "/api/uploads/parties/bjp.jpg",
  },
  INC: {
    labelHi: "कांग्रेस (INC)",
    colorHex: "#2563EB",
    fillHex: "#93C5FD",
    logoUrl: "/api/uploads/parties/inc.png",
  },
  AAP: {
    labelHi: "आप (AAP)",
    colorHex: "#0EA5E9",
    fillHex: "#7DD3FC",
    logoUrl: "/api/uploads/parties/aap.jpg",
  },
  OTH: {
    labelHi: "अन्य (OTH)",
    colorHex: "#7C3AED",
    fillHex: "#C4B5FD",
    logoUrl: null,
  },
};

const DISTRICT_BASE_PALETTE = [
  "#DBEAFE",
  "#E0F2FE",
  "#DCFCE7",
  "#FEF3C7",
  "#F3E8FF",
  "#FFE4E6",
  "#CCFBF1",
  "#E0E7FF",
  "#FCE7F3",
  "#F1F5F9",
  "#FFEDD5",
  "#ECFCCB",
];

interface HpLiveDistrictMapProps {
  initialSummary: LiveElectionSummary;
}

export function HpLiveDistrictMap({ initialSummary }: HpLiveDistrictMapProps) {
  const [summary, setSummary] = useState<LiveElectionSummary>(initialSummary);
  const [selectedDistrict, setSelectedDistrict] = useState<string>("Kangra");

  async function refreshSummary() {
    try {
      const res = await fetch("/api/live-summary", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as LiveElectionSummary;
      setSummary(data);
    } catch {
      // ignore transient network errors
    }
  }

  useEffect(() => {
    const interval = setInterval(refreshSummary, 8000);
    const onVote = () => refreshSummary();
    window.addEventListener("vm-notifications-updated", onVote);
    window.addEventListener("vm-vote-updated", onVote);
    return () => {
      clearInterval(interval);
      window.removeEventListener("vm-notifications-updated", onVote);
      window.removeEventListener("vm-vote-updated", onVote);
    };
  }, []);

  const districtDataMap = new Map<string, DistrictLiveSummary>();
  for (const d of summary.districts) {
    districtDataMap.set(d.district, d);
  }

  const activeDistrict =
    districtDataMap.get(selectedDistrict) ?? summary.districts[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-extrabold text-red-700 ring-1 ring-red-200">
            <Radio className="h-3.5 w-3.5 animate-pulse text-red-600" />
            <span>REAL-TIME DISTRICT MAP • हिमाचल के 12 जिले</span>
          </div>
          <h2 className="mt-2 text-2xl font-extrabold text-[#0B1B3B] sm:text-3xl">
            हिमाचल प्रदेश जिला-वार लाइव जनमत नक्शा (2027)
          </h2>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            नक्शे पर किसी भी जिले पर क्लिक करके उस जिले की सभी विधानसभा सीटों और पार्टियों का लाइव वोट परिणाम देखें।
          </p>
        </div>

        <Link
          href="/constituencies"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1B3B] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-blue-700 sm:text-sm"
        >
          सभी 68 विधानसभा सीटें देखें
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Main 2-Column Interactive Map + Live District Result Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT (Cols 1-7): Interactive SVG Himachal Pradesh 12-District Map */}
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-900 via-[#0B1B3B] to-[#112652] p-4 text-white shadow-lg sm:p-6 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 animate-ping rounded-full bg-emerald-400" />
              <span className="text-xs font-extrabold tracking-wide text-blue-100">
                हिमाचल प्रदेश (68 विधानसभा सीटें • 12 जिले)
              </span>
            </div>

            {/* Map Color Legend */}
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
              {(["BJP", "INC", "AAP", "OTH"] as const).map((k) => (
                <span
                  key={k}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-white"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: PARTY_META[k].colorHex }}
                  />
                  {PARTY_META[k].labelHi}
                </span>
              ))}
            </div>
          </div>

          {/* Interactive SVG Map of Himachal Pradesh */}
          <div className="relative mx-auto w-full max-w-[560px]">
            <svg
              viewBox="0 0 640 540"
              className="h-auto w-full drop-shadow-[0_12px_28px_rgba(0,0,0,0.45)]"
              role="img"
              aria-label="Himachal Pradesh District Wise Live Opinion Poll Map"
            >
              {HP_DISTRICT_SHAPES.map((shape, idx) => {
                const dInfo = districtDataMap.get(shape.district);
                const isSelected = activeDistrict?.district === shape.district;
                const leadParty = dInfo?.leadingParty ?? null;
                const fillColor = leadParty
                  ? PARTY_META[leadParty].colorHex
                  : DISTRICT_BASE_PALETTE[idx % DISTRICT_BASE_PALETTE.length];

                return (
                  <g
                    key={shape.district}
                    onClick={() => setSelectedDistrict(shape.district)}
                    className="cursor-pointer transition-all duration-200"
                  >
                    <path
                      d={shape.path}
                      fill={fillColor}
                      fillOpacity={leadParty ? (isSelected ? 0.95 : 0.82) : isSelected ? 0.95 : 0.78}
                      stroke={isSelected ? "#FACC15" : "#0F172A"}
                      strokeWidth={isSelected ? 3.5 : 1.8}
                      strokeLinejoin="round"
                      className="transition-all duration-200 hover:fill-opacity-100 hover:stroke-amber-300"
                    />
                    {/* District Name & Seat/Vote Label on Map */}
                    <text
                      x={shape.cx}
                      y={shape.cy - 4}
                      textAnchor="middle"
                      className="pointer-events-none select-none fill-[#0B1B3B] text-[13px] font-black"
                      style={{
                        paintOrder: "stroke",
                        stroke: "#FFFFFF",
                        strokeWidth: "3.5px",
                        strokeLinejoin: "round",
                      }}
                    >
                      {shape.districtHi}
                    </text>
                    <text
                      x={shape.cx}
                      y={shape.cy + 11}
                      textAnchor="middle"
                      className="pointer-events-none select-none fill-slate-900 text-[10px] font-extrabold"
                      style={{
                        paintOrder: "stroke",
                        stroke: "#FFFFFF",
                        strokeWidth: "2.8px",
                        strokeLinejoin: "round",
                      }}
                    >
                      {shape.seats} सीटें • {(dInfo?.totalVotes ?? 0).toLocaleString("en-IN")} वोट
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Quick 12-District Selector Pills Below Map */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 border-t border-white/10 pt-3">
            {HP_DISTRICT_SHAPES.map((shape) => {
              const isSelected = activeDistrict?.district === shape.district;
              const dInfo = districtDataMap.get(shape.district);
              const lead = dInfo?.leadingParty;
              return (
                <button
                  key={shape.district}
                  type="button"
                  onClick={() => setSelectedDistrict(shape.district)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition",
                    isSelected
                      ? "bg-amber-400 text-slate-950 shadow-sm"
                      : "bg-white/10 text-slate-200 hover:bg-white/20"
                  )}
                >
                  {lead && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: PARTY_META[lead].colorHex }}
                    />
                  )}
                  <span>{shape.districtHi}</span>
                  <span className="text-[10px] opacity-75">({shape.seats})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT (Cols 8-12): Selected District Real-Time Party Breakdown & Constituencies */}
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-5">
          {activeDistrict ? (
            <div className="space-y-4">
              {/* District Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-blue-600">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>जिला लाइव रिपोर्ट (District Live Result)</span>
                  </div>
                  <h3 className="mt-1 text-2xl font-black text-[#0B1B3B]">
                    {activeDistrict.districtHi}{" "}
                    <span className="text-base font-bold text-slate-500">
                      ({activeDistrict.district})
                    </span>
                  </h3>
                </div>
                <div className="rounded-2xl bg-slate-100 px-3 py-1.5 text-right">
                  <p className="text-xs font-bold text-slate-500">कुल विधानसभा</p>
                  <p className="text-lg font-black text-[#0B1B3B]">
                    {activeDistrict.totalSeats} सीटें
                  </p>
                </div>
              </div>

              {/* District Party-Wise Votes & Leading Seats Grid */}
              <div>
                <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  {activeDistrict.districtHi} जिले में पार्टी-वार लाइव स्थिति (कुल वोट:{" "}
                  {activeDistrict.totalVotes.toLocaleString("en-IN")})
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(["BJP", "INC", "AAP", "OTH"] as const).map((key) => {
                    const pMeta = PARTY_META[key];
                    const pStat = activeDistrict.parties[key];
                    const pct =
                      activeDistrict.totalVotes > 0
                        ? Number(((pStat.votes / activeDistrict.totalVotes) * 100).toFixed(1))
                        : 0;

                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {pMeta.logoUrl ? (
                            <img
                              src={pMeta.logoUrl}
                              alt={key}
                              className="h-7 w-7 shrink-0 rounded-full bg-white object-contain ring-1 ring-slate-200"
                            />
                          ) : (
                            <span
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[9px] font-black text-white"
                              style={{ backgroundColor: pMeta.colorHex }}
                            >
                              अन्य
                            </span>
                          )}
                          <div className="min-w-0 leading-tight">
                            <p className="truncate text-xs font-extrabold text-slate-900">
                              {pMeta.labelHi}
                            </p>
                            <p className="text-[10px] font-bold text-slate-500">
                              {pStat.votes.toLocaleString("en-IN")} वोट ({pct}%)
                            </p>
                          </div>
                        </div>

                        <div
                          className="shrink-0 rounded-lg px-2 py-1 text-center text-white"
                          style={{ backgroundColor: pMeta.colorHex }}
                        >
                          <p className="text-xs font-black leading-none">{pStat.leadingSeats}</p>
                          <p className="text-[8px] font-bold uppercase">बढ़त</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Constituencies List Inside Selected District */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    {activeDistrict.districtHi} की विधानसभा सीटें ({activeDistrict.constituencies.length})
                  </p>
                  <span className="text-[11px] font-semibold text-blue-600">
                    वोट देने के लिए सीट पर क्लिक करें
                  </span>
                </div>

                <div className="max-h-[260px] space-y-1.5 overflow-y-auto pr-1">
                  {activeDistrict.constituencies.map((c) => {
                    const leadMeta = c.leadingParty ? PARTY_META[c.leadingParty] : null;
                    return (
                      <Link
                        key={c.id}
                        href={`/constituency/${c.slug}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 transition hover:border-blue-400 hover:bg-blue-50/40"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="inline-flex h-6 min-w-7 items-center justify-center rounded-md bg-[#0B1B3B] px-1.5 text-[11px] font-extrabold text-white">
                            #{c.number}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold text-slate-900">
                              {c.nameHi}{" "}
                              <span className="text-xs font-medium text-slate-400">({c.name})</span>
                            </p>
                            {c.leadingCandidateNameHi ? (
                              <p className="truncate text-[10px] font-bold text-slate-600">
                                बढ़त: {c.leadingCandidateNameHi} ({c.leadingVotes.toLocaleString("en-IN")} वोट)
                              </p>
                            ) : (
                              <p className="text-[10px] text-slate-400">अभी वोटिंग शुरू करें</p>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {leadMeta ? (
                            <span
                              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white"
                              style={{ backgroundColor: leadMeta.colorHex }}
                            >
                              {leadMeta.labelHi.split(" ")[0]}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                              <BarChart3 className="h-3 w-3 text-blue-500" />
                              {c.totalVotes} वोट
                            </span>
                          )}
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}

          <Link
            href="/constituencies"
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-50 px-4 py-2.5 text-xs font-extrabold text-blue-700 transition hover:bg-[#0B1B3B] hover:text-white"
          >
            सभी 68 विधानसभा सीटों पर जाकर वोट करें
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
