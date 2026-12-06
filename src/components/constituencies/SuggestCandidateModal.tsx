"use client";

import React, { useState } from "react";
import { X, UserPlus, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

interface SuggestCandidateModalProps {
  isOpen: boolean;
  onClose: () => void;
  constituencyId: string;
  constituencyLabel: string;
  onSubmitted: () => void;
}

export function SuggestCandidateModal({
  isOpen,
  onClose,
  constituencyId,
  constituencyLabel,
  onSubmitted,
}: SuggestCandidateModalProps) {
  const [candidateName, setCandidateName] = useState("");
  const [partyName, setPartyName] = useState("");
  const [reason, setReason] = useState("");
  const [requesterName, setRequesterName] = useState("");
  const [requesterMobile, setRequesterMobile] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          constituencyId,
          candidateName,
          partyName,
          reason,
          requesterName,
          requesterMobile,
          consentGiven,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "सुझाव भेजने में त्रुटि हुई।");
      } else {
        setSuccessMsg(data.message);
        onSubmitted();
      }
    } catch {
      setError("नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।");
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetAndClose() {
    setCandidateName("");
    setPartyName("");
    setReason("");
    setRequesterName("");
    setRequesterMobile("");
    setConsentGiven(false);
    setError(null);
    setSuccessMsg(null);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="suggest-modal-title"
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={handleResetAndClose}
          className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h3 id="suggest-modal-title" className="text-lg font-extrabold text-[#0B1B3B]">
              नया उम्मीदवार जोड़ने का अनुरोध करें
            </h3>
            <p className="text-xs text-slate-500">Request to Add a New Candidate</p>
          </div>
        </div>

        {successMsg ? (
          <div className="mt-6 space-y-5 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <p className="text-sm font-semibold leading-relaxed text-slate-800">
              {successMsg}
            </p>
            <button
              type="button"
              onClick={handleResetAndClose}
              className="w-full rounded-xl bg-[#0B1B3B] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
            >
              ठीक है (Close)
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700">
                1. उम्मीदवार का पूरा नाम (Candidate Full Name) *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="उदाहरण: श्री राजेश शर्मा"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                2. विधानसभा क्षेत्र (Constituency)
              </label>
              <input
                type="text"
                readOnly
                value={constituencyLabel}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-semibold text-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                3. राजनीतिक दल (Political Party – वैकल्पिक)
              </label>
              <input
                type="text"
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder="BJP / INC / AAP / निर्दलीय / अन्य"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                4. इस उम्मीदवार को क्यों जोड़ा जाना चाहिए? (वैकल्पिक)
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="संक्षिप्त कारण लिखें..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  5. आपका नाम (वैकल्पिक)
                </label>
                <input
                  type="text"
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  placeholder="आपका नाम"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  6. मोबाइल नंबर (वैकल्पिक)
                </label>
                <input
                  type="tel"
                  value={requesterMobile}
                  onChange={(e) => setRequesterMobile(e.target.value)}
                  placeholder="10-अंकीय मोबाइल नंबर"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>
                मैं समझता/समझती हूँ कि यह केवल एक जन-सुझाव (Public Suggestion) है, आधिकारिक चुनावी नामांकन नहीं। Vote Meter Admin Team सत्यापन के बाद नाम शामिल करने का निर्णय लेगी।
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              नाम जोड़ने का अनुरोध भेजें
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
