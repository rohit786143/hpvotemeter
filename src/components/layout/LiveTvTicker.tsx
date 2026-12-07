"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { LiveElectionSummary, PartyBucketStat } from "@/lib/queries";

const DEFAULT_PARTIES: PartyBucketStat[] = [
  {
    key: "BJP",
    name: "BJP",
    nameHi: "भाजपा (BJP)",
    shortHi: "भाजपा",
    colorHex: "#F97316",
    logoUrl: "/api/uploads/parties/bjp.jpg",
    votes: 0,
    votePercentage: 0,
    leadingSeats: 0,
  },
  {
    key: "INC",
    name: "Congress",
    nameHi: "कांग्रेस (INC)",
    shortHi: "कांग्रेस",
    colorHex: "#2563EB",
    logoUrl: "/api/uploads/parties/inc.png",
    votes: 0,
    votePercentage: 0,
    leadingSeats: 0,
  },
  {
    key: "AAP",
    name: "AAP",
    nameHi: "आप (AAP)",
    shortHi: "आप",
    colorHex: "#0EA5E9",
    logoUrl: "/api/uploads/parties/aap.jpg",
    votes: 0,
    votePercentage: 0,
    leadingSeats: 0,
  },
  {
    key: "OTH",
    name: "Others",
    nameHi: "अन्य (OTH)",
    shortHi: "अन्य",
    colorHex: "#7C3AED",
    logoUrl: null,
    votes: 0,
    votePercentage: 0,
    leadingSeats: 0,
  },
];

// Preferred broadcast rotation order for the 12 districts (Mandi, Shimla, Kangra, etc.)
const DISTRICT_ROTATION_ORDER = [
  "Mandi",
  "Shimla",
  "Kangra",
  "Chamba",
  "Hamirpur",
  "Una",
  "Bilaspur",
  "Solan",
  "Sirmaur",
  "Kullu",
  "Kinnaur",
  "Lahaul and Spiti",
];

interface TickerSlide {
  id: string;
  isStatewide: boolean;
  badgeText: string;
  seatLabel: string;
  seatCount: number;
  subNote: string | null;
  parties: PartyBucketStat[];
}

export function LiveTvTicker() {
  const [summary, setSummary] = useState<LiveElectionSummary | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);

  async function fetchLiveSummary() {
    try {
      const res = await fetch("/api/live-summary", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as LiveElectionSummary;
      setSummary(data);
    } catch {
      // Ignore transient polling failures
    }
  }

  useEffect(() => {
    fetchLiveSummary();
    const pollInterval = setInterval(fetchLiveSummary, 8000);
    const onVoteUpdate = () => fetchLiveSummary();
    window.addEventListener("vm-notifications-updated", onVoteUpdate);
    window.addEventListener("vm-vote-updated", onVoteUpdate);
    return () => {
      clearInterval(pollInterval);
      window.removeEventListener("vm-notifications-updated", onVoteUpdate);
      window.removeEventListener("vm-vote-updated", onVoteUpdate);
    };
  }, []);

  // Build alternating sequence: ALL HP -> Mandi -> ALL HP -> Shimla -> ALL HP -> Kangra -> ...
  const slides = useMemo<TickerSlide[]>(() => {
    const allHpSlide: TickerSlide = {
      id: "all-hp",
      isStatewide: true,
      badgeText: "LIVE • पूरा हिमाचल",
      seatLabel: "कुल सीटें:",
      seatCount: summary?.totalSeats ?? 68,
      subNote: `(बहुमत: ${summary?.majorityMark ?? 35})`,
      parties: summary?.parties ?? DEFAULT_PARTIES,
    };

    if (!summary || !summary.districts || summary.districts.length === 0) {
      return [allHpSlide];
    }

    const orderedDistricts = [...summary.districts].sort((a, b) => {
      const ia = DISTRICT_ROTATION_ORDER.indexOf(a.district);
      const ib = DISTRICT_ROTATION_ORDER.indexOf(b.district);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

    const seq: TickerSlide[] = [];
    for (const dist of orderedDistricts) {
      // Push ALL HP before every single district
      seq.push({ ...allHpSlide, id: `all-hp-before-${dist.district}` });

      const distTotalVotes = dist.totalVotes;
      const distParties: PartyBucketStat[] = DEFAULT_PARTIES.map((base) => {
        const dp = dist.parties[base.key];
        const votes = dp?.votes ?? 0;
        const pct =
          distTotalVotes > 0 ? Number(((votes / distTotalVotes) * 100).toFixed(1)) : 0;
        return {
          ...base,
          votes,
          votePercentage: pct,
          leadingSeats: dp?.leadingSeats ?? 0,
        };
      });

      seq.push({
        id: `dist-${dist.district}`,
        isStatewide: false,
        badgeText: `जिला ${dist.districtHi}`,
        seatLabel: `${dist.districtHi} सीटें:`,
        seatCount: dist.totalSeats,
        subNote: `(${dist.district})`,
        parties: distParties,
      });
    }

    return seq;
  }, [summary]);

  // Rotate slide every 5 seconds (ALL HP -> District 1 -> ALL HP -> District 2 -> ...)
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const activeSlide = slides[slideIndex % slides.length] ?? slides[0];

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-amber-400/70 bg-gradient-to-r from-[#040A18] via-[#0B1B3B] to-[#040A18] text-white shadow-[0_-8px_25px_rgba(0,0,0,0.45)]"
      role="region"
      aria-label="Live Himachal Pradesh 2027 Election Scoreboard"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-stretch justify-between gap-1.5 px-2.5 py-1.5 sm:px-6 lg:flex-row lg:items-center lg:gap-3 lg:px-8 lg:py-2">
        {/* Left TV Broadcast Rotating Live Scope Badge + Seat Counter */}
        <div className="flex items-center justify-between gap-2 lg:justify-start">
          <div
            key={`badge-${activeSlide.id}`}
            className={`flex items-center gap-1.5 rounded px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white transition-all duration-300 sm:text-xs ${
              activeSlide.isStatewide
                ? "bg-red-600 shadow-[0_0_12px_rgba(220,38,38,0.85)]"
                : "bg-amber-500 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.85)]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 animate-ping rounded-full sm:h-2 sm:w-2 ${
                activeSlide.isStatewide ? "bg-white" : "bg-slate-950"
              }`}
            />
            <span>{activeSlide.badgeText}</span>
          </div>

          <div
            key={`seats-${activeSlide.id}`}
            className="flex items-center gap-1.5 rounded-md border border-amber-400/35 bg-white/10 px-2 py-0.5 text-[11px] font-extrabold transition-all duration-300 sm:px-2.5 sm:text-xs"
          >
            <span className="text-amber-300">{activeSlide.seatLabel}</span>
            <span className="text-xs font-black text-white sm:text-base">
              {activeSlide.seatCount}
            </span>
            {activeSlide.subNote && (
              <span className="text-[9px] font-bold text-slate-300 sm:text-[10px]">
                {activeSlide.subNote}
              </span>
            )}
          </div>
        </div>

        {/* Right TV-Style Party Scoreboard Boxes (BJP, INC, AAP, OTH) - Mobile Friendly 4-Column Grid */}
        <div
          key={`parties-${activeSlide.id}`}
          className="grid grid-cols-4 gap-1 transition-opacity duration-300 sm:gap-2.5"
        >
          {activeSlide.parties.map((p) => {
            const bgBorder =
              p.key === "BJP"
                ? "border-orange-500/70 bg-gradient-to-b from-orange-600/25 to-orange-950/75"
                : p.key === "INC"
                  ? "border-blue-400/70 bg-gradient-to-b from-blue-600/25 to-blue-950/75"
                  : p.key === "AAP"
                    ? "border-sky-400/70 bg-gradient-to-b from-sky-600/25 to-sky-950/75"
                    : "border-purple-400/70 bg-gradient-to-b from-purple-600/25 to-purple-950/75";

            return (
              <div
                key={p.key}
                className={`flex flex-col justify-between gap-1 rounded-lg border px-1.5 py-1 shadow-inner sm:flex-row sm:items-center sm:gap-2 sm:px-3 ${bgBorder}`}
              >
                <div className="flex items-center gap-1 min-w-0 sm:gap-1.5">
                  {p.logoUrl ? (
                    <img
                      src={p.logoUrl}
                      alt={p.name}
                      className="h-4 w-4 shrink-0 rounded-full bg-white object-contain p-0.5 sm:h-6 sm:w-6"
                    />
                  ) : (
                    <span
                      className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[7px] font-black text-white sm:h-6 sm:w-6 sm:text-[9px]"
                      style={{ backgroundColor: p.colorHex }}
                    >
                      अन्य
                    </span>
                  )}
                  <div className="min-w-0 leading-tight">
                    <p className="text-[10px] font-black tracking-tight text-white sm:text-xs">
                      {p.shortHi}
                    </p>
                    <p className="hidden truncate text-[10px] font-bold text-amber-300/95 sm:block">
                      {p.votes.toLocaleString("en-IN")} वोट ({p.votePercentage}%)
                    </p>
                  </div>
                </div>

                {/* Mobile Compact Row: Votes + Seat Badge | Desktop: Seat Count Box */}
                <div className="flex items-center justify-between gap-1 sm:block">
                  <span className="text-[9px] font-bold text-amber-300 sm:hidden">
                    {p.votes.toLocaleString("en-IN")} वोट
                  </span>
                  <div
                    className="flex shrink-0 items-center justify-center gap-0.5 rounded px-1.5 py-0.5 text-center leading-none shadow-xs sm:min-w-[34px] sm:flex-col sm:gap-0 sm:px-2"
                    style={{ backgroundColor: p.colorHex }}
                  >
                    <span className="text-[10px] font-black text-white sm:text-sm">
                      {p.leadingSeats}
                    </span>
                    <span className="text-[7px] font-bold uppercase text-white/95 sm:text-[8px]">
                      सीट
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
