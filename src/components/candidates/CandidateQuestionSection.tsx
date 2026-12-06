"use client";

import React, { useState } from "react";
import { MessageCircleQuestion, Send, CheckCircle2, AlertCircle, Loader2, Reply } from "lucide-react";
import { formatISTDateTime } from "@/lib/utils";

export interface AnsweredQuestionItem {
  id: string;
  askerName: string | null;
  questionText: string;
  answerText: string | null;
  createdAt: string;
  answeredAt: string | null;
}

interface CandidateQuestionSectionProps {
  candidateId: string;
  candidateName: string;
  initialQuestions: AnsweredQuestionItem[];
}

export function CandidateQuestionSection({
  candidateId,
  candidateName,
  initialQuestions,
}: CandidateQuestionSectionProps) {
  const [askerName, setAskerName] = useState("");
  const [questionText, setQuestionText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);

    try {
      // Request browser notification permission so voter gets notified when candidate replies
      if (
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "default"
      ) {
        Notification.requestPermission().catch(() => {});
      }

      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId, askerName, questionText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ type: "error", text: data.error || "सवाल भेजने में त्रुटि हुई।" });
      } else {
        setStatus({ type: "success", text: data.message });
        setAskerName("");
        setQuestionText("");
        window.dispatchEvent(new Event("vm-notifications-updated"));
      }
    } catch {
      setStatus({ type: "error", text: "नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="qa-section"
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 space-y-6"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <MessageCircleQuestion className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-[#0B1B3B]">
            {candidateName} से सीधा सवाल पूछें
          </h2>
          <p className="text-xs text-slate-500">
            आपका सवाल सीधे उम्मीदवार के डैशबोर्ड पर जाएगा। जवाब मिलते ही आपको नोटिफिकेशन मिल जाएगा।
          </p>
        </div>
      </div>

      {/* Ask Form */}
      <form onSubmit={handleAsk} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
        {status && (
          <div
            className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold ${
              status.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {status.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{status.text}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-700">आपका नाम (वैकल्पिक)</label>
          <input
            type="text"
            value={askerName}
            onChange={(e) => setAskerName(e.target.value)}
            placeholder="जैसे: रमेश कुमार"
            className="mt-1 w-full max-w-sm rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700">आपका सवाल *</label>
          <textarea
            required
            minLength={5}
            rows={3}
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder="अपने क्षेत्र के विकास, सड़क, शिक्षा, स्वास्थ्य या रोज़गार से जुड़ा सवाल पूछें..."
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B1B3B] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          सवाल भेजें (Ask Question)
        </button>
      </form>

      {/* Public Answered Q&A List */}
      <div className="space-y-3">
        <h3 className="text-sm font-extrabold text-[#0B1B3B]">
          जनता के सवाल और उम्मीदवार के जवाब ({initialQuestions.length})
        </h3>
        {initialQuestions.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
            अभी तक कोई सार्वजनिक सवाल-जवाब प्रकाशित नहीं हुआ है। ऊपर अपना पहला सवाल पूछें!
          </p>
        ) : (
          initialQuestions.map((q) => (
            <div key={q.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-bold text-slate-800">{q.askerName || "नागरिक"}</span>
                  <span>{formatISTDateTime(q.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900">प्र. {q.questionText}</p>
              </div>
              {q.answerText && (
                <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/70 p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-emerald-800">
                    <span className="inline-flex items-center gap-1">
                      <Reply className="h-3.5 w-3.5" />
                      {candidateName} का जवाब
                    </span>
                    <span className="font-normal text-emerald-700">
                      {formatISTDateTime(q.answeredAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-800">{q.answerText}</p>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
