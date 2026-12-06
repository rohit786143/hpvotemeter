"use client";

import React, { useEffect, useState } from "react";
import { Crown, Landmark, CheckCircle2, AlertCircle, Loader2, Vote } from "lucide-react";
import { PartySymbolIcon } from "@/components/brand/PartySymbolIcon";
import { cn } from "@/lib/utils";

export interface StatePollOptionView {
  id: string;
  label: string;
  labelHi: string;
  partyTag: string | null;
  photoUrl: string | null;
  colorHex: string;
  votes: number;
  percentage: number;
}

export interface StatePollView {
  id: string;
  slug: string;
  title: string;
  titleHi: string;
  descriptionHi: string | null;
  status: string;
  totalVotes: number;
  hasVoted: boolean;
  votedOptionId: string | null;
  options: StatePollOptionView[];
}

interface StateOpinionPollsProps {
  initialPolls: StatePollView[];
  constituencyId?: string;
  layout?: "grid" | "sidebar";
}

export function StateOpinionPolls({
  initialPolls,
  constituencyId,
  layout = "grid",
}: StateOpinionPollsProps) {
  const [polls, setPolls] = useState<StatePollView[]>(initialPolls);
  const [submittingPollId, setSubmittingPollId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, { type: "success" | "error"; text: string }>>({});

  useEffect(() => {
    setPolls(initialPolls);
    let active = true;
    fetch("/api/state-poll/vote", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.polls) {
          setPolls(data.polls);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialPolls]);

  if (polls.length === 0) return null;

  async function handleVote(pollId: string, optionId: string) {
    setSubmittingPollId(pollId);
    setMessages((prev) => {
      const next = { ...prev };
      delete next[pollId];
      return next;
    });

    try {
      const res = await fetch("/api/state-poll/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          statePollId: pollId,
          optionId,
          ...(constituencyId ? { constituencyId } : {}),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.code === "DUPLICATE_VOTE") {
          setPolls((prev) => prev.map((p) => (p.id === pollId ? { ...p, hasVoted: true } : p)));
        }
        setMessages((prev) => ({
          ...prev,
          [pollId]: { type: "error", text: data.error || "वोट दर्ज नहीं हो सका।" },
        }));
      } else {
        const countMap = new Map<string, number>();
        for (const item of data.counts as Array<{ optionId: string; votes: number }>) {
          countMap.set(item.optionId, item.votes);
        }

        setPolls((prev) =>
          prev.map((p) => {
            if (p.id !== pollId) return p;
            const totalVotes = data.totalVotes as number;
            return {
              ...p,
              hasVoted: true,
              votedOptionId: optionId,
              totalVotes,
              options: p.options.map((o) => {
                const v = countMap.get(o.id) ?? 0;
                const pct = totalVotes > 0 ? Number(((v / totalVotes) * 100).toFixed(1)) : 0;
                return { ...o, votes: v, percentage: pct };
              }),
            };
          })
        );

        setMessages((prev) => ({
          ...prev,
          [pollId]: { type: "success", text: data.message },
        }));
      }
    } catch {
      setMessages((prev) => ({
        ...prev,
        [pollId]: { type: "error", text: "नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।" },
      }));
    } finally {
      setSubmittingPollId(null);
    }
  }

  const isSidebar = layout === "sidebar";

  return (
    <section className="space-y-3">
      {!isSidebar && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-orange-700">
              हिमाचल महा-ओपिनियन पोल 2027
            </span>
            <h2 className="text-lg font-extrabold text-[#0B1B3B] sm:text-xl">
              मुख्यमंत्री पसंद और 2027 में किसकी सरकार?
            </h2>
          </div>
        </div>
      )}

      <div className={cn("grid grid-cols-1 gap-3.5", !isSidebar && "lg:grid-cols-2")}>
        {polls.map((poll) => {
          const isCmPoll = poll.slug === "cm-choice-2027";
          const isActive = poll.status === "ACTIVE";
          const msg = messages[poll.id];
          const isLoading = submittingPollId === poll.id;

          return (
            <div
              key={poll.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-xs",
                        isCmPoll
                          ? "bg-gradient-to-br from-orange-500 to-amber-600"
                          : "bg-gradient-to-br from-[#0B1B3B] to-blue-600"
                      )}
                    >
                      {isCmPoll ? <Crown className="h-4 w-4" /> : <Landmark className="h-4 w-4" />}
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-[#0B1B3B] leading-tight sm:text-base">
                        {poll.titleHi}
                      </h3>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                    {poll.totalVotes.toLocaleString("en-IN")} वोट
                  </span>
                </div>

                {msg && (
                  <div
                    className={cn(
                      "mt-2 flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold",
                      msg.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-rose-200 bg-rose-50 text-rose-800"
                    )}
                  >
                    {msg.type === "success" ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{msg.text}</span>
                  </div>
                )}

                <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {poll.options.map((opt) => {
                    const isSelected = poll.votedOptionId === opt.id;
                    const disabled = !isActive || poll.hasVoted || isLoading;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleVote(poll.id, opt.id)}
                        className={cn(
                          "group relative w-full overflow-hidden rounded-xl border px-2.5 py-2 text-left transition",
                          isSelected
                            ? "border-emerald-400 bg-emerald-50/50 ring-1 ring-emerald-500/20"
                            : disabled
                              ? "border-slate-200 bg-slate-50/60 cursor-default"
                              : "border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/30 cursor-pointer"
                        )}
                      >
                        {/* Live vote progress fill */}
                        {poll.totalVotes > 0 && (
                          <div
                            className="pointer-events-none absolute inset-y-0 left-0 opacity-12 transition-all duration-500"
                            style={{
                              width: `${Math.max(opt.percentage, opt.votes > 0 ? 2 : 0)}%`,
                              backgroundColor: opt.colorHex,
                            }}
                          />
                        )}

                        <div className="relative flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {opt.photoUrl ? (
                              <img
                                src={opt.photoUrl}
                                alt={opt.label}
                                className="h-7 w-7 shrink-0 rounded-full bg-white object-contain ring-1 ring-slate-200"
                              />
                            ) : !isCmPoll ? (
                              <span
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white shadow-2xs"
                                style={{ backgroundColor: opt.colorHex }}
                              >
                                <PartySymbolIcon partyTag={opt.partyTag} className="h-4 w-4" />
                              </span>
                            ) : (
                              <span
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[9px] font-extrabold text-white"
                                style={{ backgroundColor: opt.colorHex }}
                              >
                                {opt.partyTag || opt.label.slice(0, 2).toUpperCase()}
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-slate-900 leading-tight">
                                {opt.labelHi}
                              </p>
                              <p className="truncate text-[10px] text-slate-500 leading-tight">{opt.label}</p>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            {isLoading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                            ) : poll.hasVoted || poll.totalVotes > 0 ? (
                              <div className="leading-tight">
                                <p className="text-xs font-extrabold text-[#0B1B3B]">
                                  {opt.percentage}%
                                </p>
                                <p className="text-[9px] font-medium text-slate-500">
                                  {opt.votes.toLocaleString("en-IN")} वोट
                                </p>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 group-hover:bg-blue-600 group-hover:text-white transition">
                                <Vote className="h-2.5 w-2.5" />
                                चुनें
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[10px] text-slate-500">
                <span>
                  कुल वैध वोट:{" "}
                  <strong className="text-slate-900">
                    {poll.totalVotes.toLocaleString("en-IN")}
                  </strong>
                </span>
                <span>
                  {poll.hasVoted
                    ? "✓ आपका वोट दर्ज है"
                    : isActive
                      ? "एक डिवाइस = एक वोट"
                      : "पोल बंद है"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
