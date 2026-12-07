"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Vote,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  UserPlus,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Clock,
  Crown,
} from "lucide-react";
import {
  CANDIDATE_STATUS_LABELS,
  SUGGESTION_STATUS_LABELS,
  cn,
} from "@/lib/utils";
import { PartySymbolIcon } from "@/components/brand/PartySymbolIcon";
import { PollResultsCharts } from "./PollResultsCharts";
import { SuggestCandidateModal } from "./SuggestCandidateModal";
import { ShareVoteStatusCard } from "./ShareVoteStatusCard";

let sharedAudioCtx: AudioContext | null = null;

function getUnlockedAudioCtx(): AudioContext | null {
  try {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playEvmBeep(durationMs = 1100) {
  try {
    const ctx = getUnlockedAudioCtx();
    if (!ctx) return;

    const startNow = () => {
      const now = ctx.currentTime;
      const durationSec = durationMs / 1000;

      // Authentic Indian BEL/ECIL EVM piezo buzzer tone (~2400 Hz)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(2400, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.55, now + 0.015);
      gain.gain.setValueAtTime(0.55, now + Math.max(0.05, durationSec - 0.04));
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    };

    if (ctx.state === "suspended") {
      ctx.resume().then(startNow).catch(() => {});
    } else {
      startNow();
    }
  } catch {
    // ignore audio restriction
  }
}

export interface ConstituencyCandidateItem {
  id: string;
  slug: string;
  fullName: string;
  fullNameHi: string | null;
  partyName: string;
  partyNameHi: string;
  partyShortCode: string;
  partyColor: string;
  partySymbolUrl: string | null;
  photoUrl: string | null;
  shortBio: string | null;
  facebookUrl?: string | null;
  instagramUrl?: string | null;
  twitterUrl?: string | null;
  isPremium?: boolean;
  status: string;
  isVerified: boolean;
  votes: number;
  percentage: number;
}

export interface ConstituencySuggestionItem {
  id: string;
  displayName: string;
  partyName: string | null;
  uniqueRequestCount: number;
  status: string;
  latestSuggestedAt: string;
}

export interface PanchayatOption {
  id: string;
  name: string;
  nameHi: string | null;
}

interface ConstituencyInteractiveSectionProps {
  constituency: {
    id: string;
    number: number;
    name: string;
    nameHi: string;
    district: string;
    districtHi: string;
    slug: string;
  };
  poll: {
    id: string;
    status: string;
    startTime: string;
    endTime: string;
    updatedAt: string;
  } | null;
  pollEndTimeFormatted: string;
  lastUpdatedFormatted: string;
  initialCandidates: ConstituencyCandidateItem[];
  initialTotalVotes: number;
  initialHasVoted: boolean;
  initialVotedCandidateId: string | null;
  initialSuggestions: ConstituencySuggestionItem[];
  panchayats?: PanchayatOption[];
}

export function ConstituencyInteractiveSection({
  constituency,
  poll,
  pollEndTimeFormatted,
  lastUpdatedFormatted,
  initialCandidates,
  initialTotalVotes,
  initialHasVoted,
  initialVotedCandidateId,
  initialSuggestions,
  panchayats = [],
}: ConstituencyInteractiveSectionProps) {
  const router = useRouter();
  const [candidates, setCandidates] = useState(initialCandidates);
  const [totalVotes, setTotalVotes] = useState(initialTotalVotes);
  const [hasVoted, setHasVoted] = useState(initialHasVoted);
  const [votedCandidateId, setVotedCandidateId] = useState(initialVotedCandidateId);

  useEffect(() => {
    setCandidates(initialCandidates);
    setTotalVotes(initialTotalVotes);
    setHasVoted(initialHasVoted);
    setVotedCandidateId(initialVotedCandidateId);

    let active = true;
    fetch(`/api/constituencies/${constituency.slug}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.candidates)) setCandidates(data.candidates);
        if (typeof data.totalValidVotes === "number") setTotalVotes(data.totalValidVotes);
        if (typeof data.hasVoted === "boolean") setHasVoted(data.hasVoted);
        setVotedCandidateId(data.votedCandidateId ?? null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [
    constituency.slug,
    initialCandidates,
    initialTotalVotes,
    initialHasVoted,
    initialVotedCandidateId,
  ]);

  const [confirmCandidate, setConfirmCandidate] = useState<ConstituencyCandidateItem | null>(null);
  const [selectedPanchayatId, setSelectedPanchayatId] = useState("");
  const [panchayatSearch, setPanchayatSearch] = useState("");
  const [popupError, setPopupError] = useState<string | null>(null);
  const [voting, setVoting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [showPostVoteShare, setShowPostVoteShare] = useState(false);

  const isPollActive =
    poll !== null &&
    poll.status === "ACTIVE" &&
    new Date() >= new Date(poll.startTime) &&
    new Date() <= new Date(poll.endTime);

  async function submitConfirmedVote() {
    if (!poll || !confirmCandidate) return;
    if (panchayats.length > 0 && !selectedPanchayatId) {
      setPopupError("कृपया वोट दर्ज करने से पहले सूची से अपनी पंचायत / वार्ड चुनें।");
      return;
    }
    // Unlock browser AudioContext synchronously inside user click gesture so confirmation beep always plays
    getUnlockedAudioCtx();
    setPopupError(null);
    setVoting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pollId: poll.id,
          constituencyId: constituency.id,
          candidateId: confirmCandidate.id,
          ...(selectedPanchayatId ? { panchayatId: selectedPanchayatId } : {}),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.code === "DUPLICATE_VOTE") {
          setHasVoted(true);
        }
        setFeedback({ type: "error", message: data.error || "वोट दर्ज नहीं हो सका।" });
        setConfirmCandidate(null);
      } else {
        setHasVoted(true);
        setVotedCandidateId(confirmCandidate.id);
        setTotalVotes(data.totalValidVotes);
        playEvmBeep(1100);

        const countMap = new Map<string, number>();
        for (const item of data.counts as Array<{ candidateId: string; votes: number }>) {
          countMap.set(item.candidateId, item.votes);
        }

        setCandidates((prev) =>
          prev.map((c) => {
            const v = countMap.get(c.id) ?? 0;
            const pct =
              data.totalValidVotes > 0
                ? Number(((v / data.totalValidVotes) * 100).toFixed(1))
                : 0;
            return { ...c, votes: v, percentage: pct };
          })
        );

        setFeedback({ type: "success", message: data.message });
        setConfirmCandidate(null);
        setSelectedPanchayatId("");
        setPanchayatSearch("");
        setShowPostVoteShare(true);
        // Activate voter notifications on vote & refresh notification bell + bottom TV scoreboard
        if (
          typeof window !== "undefined" &&
          "Notification" in window &&
          Notification.permission === "default"
        ) {
          Notification.requestPermission().catch(() => {});
        }
        window.dispatchEvent(new Event("vm-notifications-updated"));
        window.dispatchEvent(new Event("vm-vote-updated"));
      }
    } catch {
      setPopupError("नेटवर्क त्रुटि हुई। कृपया पुनः प्रयास करें।");
    } finally {
      setVoting(false);
    }
  }

  return (
    <div className="space-y-10">
      {/* Feedback Banner */}
      {feedback && (
        <div
          className={cn(
            "flex items-start gap-3 rounded-2xl border p-4 text-sm font-semibold shadow-sm",
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          )}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {hasVoted && !feedback && (
        <div className="flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 p-4 text-sm font-semibold text-blue-900">
          <UserCheck className="h-5 w-5 shrink-0 text-blue-600" />
          <span>
            आप विधानसभा ओपिनियन पोल में अपना वोट दर्ज कर चुके हैं। एक मतदाता केवल एक ही विधानसभा क्षेत्र के उम्मीदवार को वोट दे सकता है।
          </span>
        </div>
      )}

      {/* 100% Authentic Physical Indian EVM (Electronic Voting Machine) Ballot Unit */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-[#0B1B3B]">
              इलेक्ट्रॉनिक वोटिंग मशीन (EVM Ballot Unit)
            </h2>
            <p className="text-sm text-slate-600">
              अपने पसंदीदा उम्मीदवार के नाम व चुनाव चिह्न के सामने वाला <strong>नीला बटन (Blue Button)</strong> दबाएँ
            </p>
          </div>
          {!isPollActive && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
              <Clock className="h-3.5 w-3.5" />
              यह पोल वर्तमान में वोटिंग के लिए बंद है
            </span>
          )}
        </div>

        {candidates.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-lg font-bold text-slate-800">
              इस विधानसभा क्षेत्र में अभी कोई उम्मीदवार प्रकाशित नहीं हुआ है।
            </p>
            <p className="mt-1.5 text-sm text-slate-500">
              आप नीचे दिए गए बटन के माध्यम से अपने क्षेत्र के संभावित उम्मीदवार का नाम सुझा सकते हैं।
            </p>
            <button
              type="button"
              onClick={() => setSuggestOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
            >
              <UserPlus className="h-4 w-4" />+ नया उम्मीदवार जोड़ने का अनुरोध करें
            </button>
          </div>
        ) : (
          /* Outer Moulded ABS Plastic EVM Ballot Unit Casing (Mobile & Desktop Responsive) */
          <div className="relative mx-auto max-w-3xl select-none rounded-2xl border-t-4 border-l-4 border-r-[6px] border-b-[6px] border-t-[#F1F5F9] border-l-[#E2E8F0] border-r-[#94A3B8] border-b-[#64748B] bg-gradient-to-b from-[#E2E7EC] via-[#D5DCE4] to-[#C7D0DA] p-2 shadow-[0_18px_45px_rgba(15,23,42,0.32),inset_0_2px_4px_rgba(255,255,255,0.9)] sm:rounded-[28px] sm:border-r-8 sm:border-b-8 sm:p-6">
            {/* Corner Screw Rivets */}
            <span className="pointer-events-none absolute left-3 top-3 h-2.5 w-2.5 rounded-full border border-slate-500 bg-slate-400 shadow-inner" />
            <span className="pointer-events-none absolute right-3 top-3 h-2.5 w-2.5 rounded-full border border-slate-500 bg-slate-400 shadow-inner" />
            <span className="pointer-events-none absolute bottom-3 left-3 h-2.5 w-2.5 rounded-full border border-slate-500 bg-slate-400 shadow-inner" />
            <span className="pointer-events-none absolute bottom-3 right-3 h-2.5 w-2.5 rounded-full border border-slate-500 bg-slate-400 shadow-inner" />

            {/* Top Molded EVM Control Header (Ready Lamp + Unit Number Window) */}
            <div className="mb-4 flex items-center justify-between rounded-xl border-2 border-[#A8B3C2] bg-[#C8D1DC] px-4 py-2.5 shadow-[inset_0_2px_5px_rgba(0,0,0,0.18)]">
              {/* Green Ready LED Lamp Assembly */}
              <div className="flex items-center gap-2.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-slate-700 bg-slate-900 shadow-inner">
                  <span
                    className={cn(
                      "h-3.5 w-3.5 rounded-full transition-all",
                      isPollActive
                        ? "bg-[#22C55E] shadow-[0_0_12px_3px_rgba(34,197,94,0.95)]"
                        : "bg-emerald-950"
                    )}
                  />
                </div>
                <div className="leading-none">
                  <p className="text-[11px] font-black uppercase tracking-widest text-slate-800">
                    READY
                  </p>
                  <p className="text-[9px] font-bold text-slate-600">तैयार</p>
                </div>
              </div>

              {/* Center Embossed Machine Title */}
              <div className="text-center">
                <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-700 drop-shadow-[0_1px_0_rgba(255,255,255,0.8)] sm:text-sm">
                  BALLOT UNIT • बैलेट यूनिट
                </p>
                <p className="text-[10px] font-bold text-slate-600">
                  #{constituency.number} {constituency.nameHi} ({constituency.name})
                </p>
              </div>

              {/* Right Unit Number Digital Window */}
              <div className="flex items-center gap-1.5">
                <span className="hidden text-[10px] font-bold uppercase text-slate-600 sm:inline">
                  UNIT
                </span>
                <div className="rounded border-2 border-slate-600 bg-slate-900 px-2 py-0.5 font-mono text-xs font-black text-amber-400 shadow-inner">
                  01
                </div>
              </div>
            </div>

            {/* Main EVM Body: Left Acrylic Ballot Paper Window + Right Molded Button Column (Minimum 7 Slots, Auto-Expands on 8+) */}
            {(() => {
              const totalSlots = Math.max(7, candidates.length);
              const evmSlots = Array.from({ length: totalSlots }, (_, idx) => candidates[idx] ?? null);

              return (
                <div className="grid grid-cols-12 items-stretch gap-0">
                  {/* LEFT SIDE (Cols 1-9 on mobile, 1-8 on desktop): Recessed Clear Acrylic Glass Window over Printed White Ballot Paper */}
                  <div className="col-span-9 overflow-hidden rounded-l-xl border-[3px] border-r-2 border-[#7E8B9B] bg-white shadow-[inset_0_3px_10px_rgba(0,0,0,0.22)] sm:col-span-8 sm:border-4">
                    <div className="divide-y-[2.5px] divide-black">
                      {evmSlots.map((c, index) => {
                        if (!c) {
                          return (
                            <div
                              key={`empty-ballot-${index}`}
                              className="grid h-[86px] grid-cols-12 items-stretch bg-[#FFFEF9] sm:h-[104px]"
                            >
                              {/* Ballot Col 1: Serial Number */}
                              <div className="col-span-1 flex items-center justify-center border-r-[2px] border-black px-0.5 text-sm font-black text-black sm:col-span-2 sm:px-1 sm:text-2xl">
                                {index + 1}
                              </div>
                              {/* Ballot Col 2: Blank Candidate Name & Photo Box */}
                              <div className="col-span-8 border-r-[2px] border-black px-1.5 py-1.5 sm:col-span-7 sm:px-3 sm:py-2" />
                              {/* Ballot Col 3: Blank Election Symbol Box */}
                              <div className="col-span-3 bg-white p-1 sm:p-1.5" />
                            </div>
                          );
                        }

                        const isNota = c.partyShortCode === "NOTA";
                        const hasSocials =
                          c.isPremium &&
                          !isNota &&
                          Boolean(c.facebookUrl || c.instagramUrl || c.twitterUrl);

                        return (
                          <div
                            key={c.id}
                            className="grid min-h-[86px] grid-cols-12 items-stretch bg-[#FFFEF9] sm:h-[104px]"
                          >
                            {/* Ballot Col 1: Serial Number */}
                            <div className="col-span-1 flex items-center justify-center border-r-[2px] border-black px-0.5 text-sm font-black text-black sm:col-span-2 sm:px-1 sm:text-2xl">
                              {index + 1}
                            </div>

                            {/* Ballot Col 2: Social Links Above Name + Full Candidate Name + Profile/Q&A Button + Circular Photo */}
                            <div className="col-span-8 flex items-center justify-between gap-1.5 border-r-[2px] border-black px-1.5 py-1.5 sm:col-span-7 sm:gap-2 sm:px-3 sm:py-1.5">
                              <div className="min-w-0 flex-1">
                                {/* Social Media Icons + Names ABOVE Candidate Name */}
                                {hasSocials && (
                                  <div className="mb-0.5 flex flex-wrap items-center gap-1">
                                    {c.facebookUrl && (
                                      <a
                                        href={c.facebookUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-0.5 rounded border border-blue-200 bg-blue-50 px-1 py-0.5 text-[8px] font-extrabold text-[#1877F2] transition hover:bg-[#1877F2] hover:text-white sm:gap-1 sm:px-1.5 sm:text-[9px]"
                                      >
                                        <svg className="h-2.5 w-2.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                                          <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                                        </svg>
                                        <span>Facebook</span>
                                      </a>
                                    )}
                                    {c.instagramUrl && (
                                      <a
                                        href={c.instagramUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-0.5 rounded border border-pink-200 bg-pink-50 px-1 py-0.5 text-[8px] font-extrabold text-pink-700 transition hover:bg-pink-600 hover:text-white sm:gap-1 sm:px-1.5 sm:text-[9px]"
                                      >
                                        <svg className="h-2.5 w-2.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                                          <path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1.1.4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.9c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.4-2.2.4-1.3.1-1.6.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1.1-.4-2.2-.1-1.3-.1-1.6-.1-4.8s0-3.6.1-4.9c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1.1-.4 2.2-.4 1.3-.1 1.6-.1 4.9-.1M12 0C8.7 0 8.3 0 7.1.1 5.8.1 4.9.3 4.1.6c-.8.3-1.5.7-2.2 1.4C1.2 2.7.8 3.4.5 4.1.2 4.9 0 5.8 0 7.1.1 8.3 0 8.7 0 12s0 3.7.1 4.9c.1 1.3.2 2.2.6 2.9.3.8.7 1.5 1.4 2.2.7.7 1.3 1.1 2.1 1.4.8.3 1.6.5 2.9.6 1.2.1 1.6.1 4.9.1s3.7 0 4.9-.1c1.3-.1 2.2-.2 2.9-.6.8-.3 1.5-.7 2.2-1.4.7-.7 1.1-1.3 1.4-2.1.3-.8.5-1.6.6-2.9.1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.1-1.3-.2-2.2-.6-2.9-.3-.8-.7-1.5-1.4-2.2C21.3 1.2 20.6.8 19.9.5 19.1.2 18.2 0 16.9 0 15.7 0 15.3 0 12 0zm0 5.8c-3.4 0-6.2 2.8-6.2 6.2s2.8 6.2 6.2 6.2 6.2-2.8 6.2-6.2-2.8-6.2-6.2-6.2zm0 10.2c-2.2 0-4-1.8-4-4s1.8-4 4-4 4 1.8 4 4-1.8 4-4 4zm6.4-11.8c-.8 0-1.4.6-1.4 1.4s.6 1.4 1.4 1.4 1.4-.6 1.4-1.4-.6-1.4-1.4-1.4z" />
                                        </svg>
                                        <span>Instagram</span>
                                      </a>
                                    )}
                                    {c.twitterUrl && (
                                      <a
                                        href={c.twitterUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-0.5 rounded border border-slate-300 bg-slate-100 px-1 py-0.5 text-[8px] font-extrabold text-slate-900 transition hover:bg-slate-900 hover:text-white sm:gap-1 sm:px-1.5 sm:text-[9px]"
                                      >
                                        <svg className="h-2.5 w-2.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                                        </svg>
                                        <span>Twitter</span>
                                      </a>
                                    )}
                                  </div>
                                )}

                                <p className="line-clamp-2 break-words text-[12px] font-black leading-tight text-black sm:text-base">
                                  {c.fullNameHi || c.fullName}
                                </p>
                                {c.fullNameHi && !isNota && (
                                  <p className="line-clamp-1 text-[9px] font-bold leading-tight text-slate-700 sm:text-xs">
                                    {c.fullName}
                                  </p>
                                )}

                                {/* Premium Candidate Profile & Q&A Link */}
                                {c.isPremium && !isNota && (
                                  <div className="mt-1">
                                    <Link
                                      href={`/candidate/${c.slug}`}
                                      className="inline-flex items-center gap-0.5 rounded border border-amber-400 bg-amber-100 px-1 py-0.5 text-[8px] font-extrabold text-amber-950 transition hover:bg-amber-200 sm:gap-1 sm:px-2 sm:text-[10px]"
                                    >
                                      <Crown className="h-2.5 w-2.5 shrink-0 text-amber-700 sm:h-3 sm:w-3" />
                                      <span>प्रोफाइल देखें और सवाल पूछें ↗</span>
                                    </Link>
                                  </div>
                                )}
                              </div>

                              {/* Candidate Photo in Circle on Right of Name Cell */}
                              {c.photoUrl ? (
                                <img
                                  src={c.photoUrl}
                                  alt={c.fullName}
                                  className="h-9 w-9 shrink-0 rounded-full border-2 border-slate-800 bg-white object-cover shadow-xs sm:h-14 sm:w-14"
                                />
                              ) : (
                                <div
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-slate-800 text-[9px] font-black text-white shadow-xs sm:h-14 sm:w-14 sm:text-xs"
                                  style={{ backgroundColor: c.partyColor }}
                                >
                                  {isNota
                                    ? "NOTA"
                                    : c.fullName
                                        .split(" ")
                                        .map((w) => w[0])
                                        .join("")
                                        .slice(0, 2)
                                        .toUpperCase()}
                                </div>
                              )}
                            </div>

                            {/* Ballot Col 3: Election Symbol Box + Party Name Below Logo */}
                            <div className="col-span-3 flex flex-col items-center justify-center gap-0.5 bg-white px-0.5 py-1 text-center sm:px-1">
                              {c.partySymbolUrl ? (
                                <img
                                  src={c.partySymbolUrl}
                                  alt={c.partyShortCode}
                                  className="h-9 w-9 shrink-0 object-contain sm:h-12 sm:w-12"
                                />
                              ) : isNota ? (
                                <div className="flex h-7 w-10 shrink-0 items-center justify-center rounded border-2 border-black bg-black text-[8px] font-black tracking-tighter text-white sm:h-10 sm:w-14 sm:text-[11px]">
                                  NOTA
                                </div>
                              ) : (
                                <div
                                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white shadow-sm sm:h-11 sm:w-11"
                                  style={{ backgroundColor: c.partyColor }}
                                >
                                  <PartySymbolIcon partyTag={c.partyShortCode} className="h-4 w-4 sm:h-7 sm:w-7" />
                                </div>
                              )}
                              <span className="line-clamp-2 max-w-full text-[7.5px] font-extrabold leading-tight text-slate-900 sm:text-[10px]">
                                {isNota ? "नोटा (NOTA)" : c.partyNameHi}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* RIGHT SIDE (Cols 10-12 on mobile, 9-12 on desktop): Physical Molded Plastic Button Panel */}
                  <div className="col-span-3 flex flex-col justify-between divide-y-[2.5px] divide-[#9BA7B6] rounded-r-xl border-[3px] border-l-2 border-[#7E8B9B] bg-gradient-to-r from-[#C5CED8] via-[#D2DAE2] to-[#C2CBD6] shadow-[inset_0_2px_4px_rgba(255,255,255,0.7)] sm:col-span-4 sm:border-4">
                    {evmSlots.map((c, index) => {
                      if (!c) {
                        return (
                          <div
                            key={`empty-btn-${index}`}
                            className="flex h-[86px] items-center justify-around gap-1 px-1 py-1.5 sm:h-[104px] sm:gap-1.5 sm:px-3.5 sm:py-2"
                          >
                            {/* Molded Left-Pointing Arrow + Unlit Red LED Lamp */}
                            <div className="flex items-center gap-0.5 sm:gap-1">
                              <span className="text-[10px] font-black text-slate-500 sm:text-sm">
                                ◄
                              </span>
                              <div className="flex h-4 w-4 items-center justify-center rounded-full border border-slate-700 bg-[#2A0A0E] shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)] sm:h-7 sm:w-7 sm:border-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-[#4A1217] sm:h-4 sm:w-4" />
                              </div>
                            </div>

                            {/* Recessed Plastic Socket + Inactive/Masked Dark-Blue 3D EVM Capsule Push-Button */}
                            <div className="flex flex-1 items-center justify-center rounded-full border border-[#8D99A8] bg-[#A7B2C0] p-0.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.45)] sm:border-2 sm:p-1.5">
                              <button
                                type="button"
                                disabled
                                aria-label={`Empty EVM Slot ${index + 1}`}
                                className="h-6 w-full max-w-[52px] cursor-not-allowed rounded-full border-t border-b-[3px] border-t-blue-400/40 border-b-[#06112B] bg-gradient-to-b from-[#1D4ED8]/80 via-[#13327B]/80 to-[#0A1D4E]/85 opacity-80 shadow-[0_2px_4px_rgba(0,0,0,0.4),inset_0_1px_2px_rgba(255,255,255,0.3)] sm:h-10 sm:max-w-[118px] sm:border-b-4"
                              />
                            </div>
                          </div>
                        );
                      }

                      const isSelectedByUser = votedCandidateId === c.id;
                      const isConfirmingThis = confirmCandidate?.id === c.id;
                      const redLightActive = isSelectedByUser || isConfirmingThis;

                      return (
                        <div
                          key={`btn-${c.id}`}
                          className="flex min-h-[86px] flex-1 items-center justify-around gap-1 px-1 py-1.5 sm:h-[104px] sm:gap-1.5 sm:px-3.5 sm:py-2"
                        >
                          {/* Molded Left-Pointing Arrow + Recessed Red LED Lamp */}
                          <div className="flex items-center gap-0.5 sm:gap-1">
                            <span
                              className={cn(
                                "text-[10px] font-black transition-colors sm:text-sm",
                                redLightActive ? "text-red-600" : "text-slate-600"
                              )}
                            >
                              ◄
                            </span>
                            <div className="flex h-4 w-4 items-center justify-center rounded-full border border-slate-700 bg-[#2A0A0E] shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)] sm:h-7 sm:w-7 sm:border-2">
                              <span
                                className={cn(
                                  "h-2.5 w-2.5 rounded-full transition-all duration-150 sm:h-4 sm:w-4",
                                  redLightActive
                                    ? "bg-[#FF1E1E] shadow-[0_0_14px_4px_rgba(255,30,30,0.95)] scale-110"
                                    : "bg-[#5C1219]"
                                )}
                              />
                            </div>
                          </div>

                          {/* Recessed Plastic Socket + Physical Blank Dark-Blue 3D EVM Capsule Push-Button */}
                          <div className="flex flex-1 items-center justify-center rounded-full border border-[#8D99A8] bg-[#A7B2C0] p-0.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.45)] sm:border-2 sm:p-1.5">
                            <button
                              type="button"
                              aria-label={`Vote for ${c.fullNameHi || c.fullName}`}
                              title={`${c.fullNameHi || c.fullName} को वोट देने के लिए नीला बटन दबाएँ`}
                              onClick={() => {
                                playEvmBeep(220);
                                if (!isPollActive) return;
                                if (hasVoted) {
                                  setFeedback({
                                    type: "error",
                                    message:
                                      "आप पहले ही एक विधानसभा में अपना वोट दर्ज कर चुके हैं। एक मतदाता किसी दूसरी विधानसभा के उम्मीदवार या दोबारा वोट नहीं दे सकता।",
                                  });
                                  return;
                                }
                                setConfirmCandidate(c);
                              }}
                              className="h-6 w-full max-w-[52px] rounded-full border-t border-b-[3px] border-t-blue-400/60 border-b-[#06112B] bg-gradient-to-b from-[#1D4ED8] via-[#13327B] to-[#0A1D4E] shadow-[0_3px_5px_rgba(0,0,0,0.5),inset_0_1px_2px_rgba(255,255,255,0.45)] transition-all duration-100 hover:from-[#2563EB] hover:via-[#173D94] hover:to-[#0D2563] active:translate-y-0.5 active:border-b-2 active:shadow-inner cursor-pointer sm:h-10 sm:max-w-[118px] sm:border-b-4"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Bottom Molded EVM Serial Stamp Footer */}
            <div className="mt-3 flex items-center justify-between px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
              <span>BEL / ECIL MODEL M3 • BALLOT UNIT</span>
              <span>VOTE METER HP-2027</span>
            </div>
          </div>
        )}
      </section>

      {/* Viral Landscape Vote Status Share Card (Directly Below EVM) */}
      <ShareVoteStatusCard
        constituency={constituency}
        candidates={candidates}
        totalVotes={totalVotes}
        variant="inline"
      />

      {/* Request to Add a New Candidate Section */}
      <section className="rounded-3xl border border-blue-200/80 bg-gradient-to-br from-[#0B1B3B] via-[#10285A] to-[#1D4ED8] p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <h2 className="text-xl font-extrabold sm:text-2xl">
            नया उम्मीदवार जोड़ने का अनुरोध
          </h2>
          <button
            type="button"
            onClick={() => setSuggestOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-orange-500 px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-orange-950/30 transition hover:bg-orange-600"
          >
            <UserPlus className="h-4 w-4" />+ नया उम्मीदवार जोड़ने का अनुरोध करें
          </button>
        </div>
      </section>

      {/* Live Opinion Poll Charts */}
      <PollResultsCharts
        candidates={candidates}
        totalValidVotes={totalVotes}
        pollEndTimeFormatted={pollEndTimeFormatted}
        lastUpdatedFormatted={lastUpdatedFormatted}
      />

      {/* Vote Confirmation Popup (Compact, Elevated Above Bottom Bar, Nothing Removed) */}
      {confirmCandidate && (
        <div
          className="fixed inset-0 z-[80] flex items-start justify-center bg-slate-950/60 px-4 pt-6 pb-20 backdrop-blur-sm sm:pt-12"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[82vh] w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-5">
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Vote className="h-5 w-5" />
            </div>
            <h3 className="mt-2.5 text-center text-base font-extrabold leading-snug text-[#0B1B3B]">
              क्या आप इस उम्मीदवार के लिए अपनी राय दर्ज करना चाहते हैं?
            </h3>
            <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-center">
              <p className="text-sm font-extrabold text-slate-900">
                {confirmCandidate.fullNameHi || confirmCandidate.fullName}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-600">
                {confirmCandidate.partyNameHi} ({confirmCandidate.partyShortCode}) •{" "}
                {constituency.nameHi}
              </p>
            </div>

            {/* Panchayat / Ward Selector before Vote */}
            {panchayats.length > 0 && (
              <div
                className={cn(
                  "mt-3 space-y-1.5 rounded-xl border p-2.5",
                  popupError
                    ? "border-rose-300 bg-rose-50/60"
                    : "border-blue-200 bg-blue-50/50"
                )}
              >
                <label className="block text-[11px] font-extrabold text-[#0B1B3B]">
                  अपनी पंचायत / वार्ड चुनें (Select Your Panchayat) *
                </label>
                <input
                  type="text"
                  value={panchayatSearch}
                  onChange={(e) => {
                    setPanchayatSearch(e.target.value);
                    setPopupError(null);
                  }}
                  placeholder="पंचायत का नाम खोजें..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                />
                <select
                  required
                  value={selectedPanchayatId}
                  onChange={(e) => {
                    setSelectedPanchayatId(e.target.value);
                    setPopupError(null);
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">-- सूची से अपनी पंचायत / वार्ड चुनें --</option>
                  {panchayats
                    .filter((p) => {
                      const q = panchayatSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        p.name.toLowerCase().includes(q) ||
                        (p.nameHi && p.nameHi.toLowerCase().includes(q))
                      );
                    })
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nameHi ? `${p.nameHi} (${p.name})` : p.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {popupError && (
              <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{popupError}</span>
              </div>
            )}

            <p className="mt-2.5 text-center text-[11px] text-slate-500">
              एक डिवाइस से इस पोल में केवल एक बार राय दर्ज की जा सकती है।
            </p>
            <div className="mt-3.5 flex gap-2.5">
              <button
                type="button"
                disabled={voting}
                onClick={() => {
                  setConfirmCandidate(null);
                  setSelectedPanchayatId("");
                  setPanchayatSearch("");
                  setPopupError(null);
                }}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:text-sm"
              >
                रद्द करें
              </button>
              <button
                type="button"
                disabled={voting}
                onClick={submitConfirmedVote}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60 sm:text-sm cursor-pointer"
              >
                {voting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                हाँ, वोट दर्ज करें
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post-Vote Celebratory Share Popup (Shows Only Live Constituency Status, Never Voter's Choice) */}
      {showPostVoteShare && (
        <div
          className="fixed inset-0 z-[85] flex items-start justify-center bg-slate-950/70 px-3 pt-4 pb-20 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-3xl">
            <ShareVoteStatusCard
              constituency={constituency}
              candidates={candidates}
              totalVotes={totalVotes}
              variant="post-vote"
              onClose={() => setShowPostVoteShare(false)}
            />
          </div>
        </div>
      )}

      {/* Suggest New Candidate Modal */}
      <SuggestCandidateModal
        isOpen={suggestOpen}
        onClose={() => setSuggestOpen(false)}
        constituencyId={constituency.id}
        constituencyLabel={`#${constituency.number} ${constituency.nameHi} (${constituency.name}) – जिला ${constituency.districtHi}`}
        onSubmitted={() => router.refresh()}
      />
    </div>
  );
}
