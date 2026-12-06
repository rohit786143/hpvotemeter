"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Crown,
  BarChart3,
  MessageCircleQuestion,
  CheckCircle2,
  Clock,
  Save,
  Upload,
  LogOut,
  ExternalLink,
  Send,
  EyeOff,
  Loader2,
} from "lucide-react";
import { VoteMeterLogo } from "@/components/brand/VoteMeterLogo";
import { formatISTDateTime } from "@/lib/utils";

interface QuestionRow {
  id: string;
  askerName: string | null;
  questionText: string;
  answerText: string | null;
  status: "PENDING" | "ANSWERED" | "HIDDEN";
  createdAt: string;
  answeredAt: string | null;
}

interface DashboardPayload {
  candidate: {
    id: string;
    slug: string;
    fullName: string;
    fullNameHi: string | null;
    loginEmail: string | null;
    constituency: { number: number; name: string; nameHi: string; district: string; slug: string };
    party: { name: string; nameHi: string; shortCode: string; colorHex: string } | null;
    photoUrl: string | null;
    thumbnailUrl: string | null;
    shortBio: string | null;
    detailedBio: string | null;
    education: string | null;
    profession: string | null;
    previousPositions: string | null;
    facebookUrl: string | null;
    instagramUrl: string | null;
    twitterUrl: string | null;
  };
  stats: {
    candidateVotes: number;
    totalPollVotes: number;
    voteShare: number;
    totalQuestions: number;
    pendingQuestions: number;
    answeredQuestions: number;
  };
  questions: QuestionRow[];
  panchayatBreakdown?: Array<{
    panchayatId: string;
    name: string;
    nameHi: string | null;
    votes: number;
    percentage: number;
  }>;
}

export default function CandidatePortalDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"questions" | "panchayats" | "profile">("questions");

  // Profile form state
  const [form, setForm] = useState({
    fullNameHi: "",
    photoUrl: "",
    shortBio: "",
    detailedBio: "",
    education: "",
    profession: "",
    previousPositions: "",
    facebookUrl: "",
    instagramUrl: "",
    twitterUrl: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  // Reply drafts per question id
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);

  async function loadDashboard() {
    setLoading(true);
    const res = await fetch("/api/candidate-portal/dashboard", { cache: "no-store" });
    if (res.status === 401) {
      router.push("/candidate-portal/login");
      return;
    }
    const payload = (await res.json()) as DashboardPayload;
    setData(payload);
    setForm({
      fullNameHi: payload.candidate.fullNameHi || "",
      photoUrl: payload.candidate.photoUrl || "",
      shortBio: payload.candidate.shortBio || "",
      detailedBio: payload.candidate.detailedBio || "",
      education: payload.candidate.education || "",
      profession: payload.candidate.profession || "",
      previousPositions: payload.candidate.previousPositions || "",
      facebookUrl: payload.candidate.facebookUrl || "",
      instagramUrl: payload.candidate.instagramUrl || "",
      twitterUrl: payload.candidate.twitterUrl || "",
    });
    const drafts: Record<string, string> = {};
    for (const q of payload.questions) {
      if (q.answerText) drafts[q.id] = q.answerText;
    }
    setReplyDrafts(drafts);
    setLoading(false);
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/candidate-portal/upload", { method: "POST", body: fd });
    const d = await res.json();
    if (res.ok && d.photoUrl) {
      setForm((prev) => ({ ...prev, photoUrl: d.photoUrl }));
    }
    setUploading(false);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    const res = await fetch("/api/candidate-portal/dashboard", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await res.json();
    setSavingProfile(false);
    if (res.ok) {
      setProfileMsg("आपकी प्रोफाइल सफलतापूर्वक अपडेट हो गई है!");
      loadDashboard();
    } else {
      setProfileMsg(d.error || "अपडेट करने में त्रुटि हुई।");
    }
  }

  async function handleSendReply(questionId: string) {
    const answerText = (replyDrafts[questionId] || "").trim();
    if (answerText.length < 2) return;
    setReplyingId(questionId);
    const res = await fetch(`/api/candidate-portal/questions/${questionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answerText }),
    });
    setReplyingId(null);
    if (res.ok) {
      loadDashboard();
    }
  }

  async function handleHideQuestion(questionId: string) {
    await fetch(`/api/candidate-portal/questions/${questionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "HIDDEN" }),
    });
    loadDashboard();
  }

  async function handleLogout() {
    await fetch("/api/candidate-portal/auth/logout", { method: "POST" });
    router.push("/candidate-portal/login");
  }

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        प्रीमियम उम्मीदवार डैशबोर्ड लोड हो रहा है...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-[#07122A] text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <VoteMeterLogo variant="light" />
            <span className="hidden rounded-full bg-amber-500/20 border border-amber-400/40 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 sm:inline-flex items-center gap-1">
              <Crown className="h-3 w-3" />
              प्रीमियम डैशबोर्ड
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href={`/candidate/${data.candidate.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
            >
              मेरी प्रोफाइल
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-xl bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/30"
            >
              <LogOut className="h-3.5 w-3.5" />
              लॉगआउट
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {/* Candidate Summary Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4">
            {data.candidate.photoUrl ? (
              <img
                src={data.candidate.photoUrl}
                alt={data.candidate.fullName}
                className="h-16 w-16 rounded-2xl object-cover ring-2 ring-amber-300"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0B1B3B] text-lg font-extrabold text-white">
                {data.candidate.fullName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-xl font-extrabold text-[#0B1B3B]">
                {data.candidate.fullNameHi || data.candidate.fullName}
              </h1>
              <p className="text-xs text-slate-500">
                #{data.candidate.constituency.number} {data.candidate.constituency.nameHi} (
                {data.candidate.constituency.district}) •{" "}
                {data.candidate.party?.nameHi || "निर्दलीय"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab("questions")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === "questions"
                  ? "bg-[#0B1B3B] text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              जनता के सवाल ({data.stats.pendingQuestions} लंबित)
            </button>
            <button
              type="button"
              onClick={() => setTab("panchayats")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === "panchayats"
                  ? "bg-[#0B1B3B] text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              पंचायत-वार वोट ({data.panchayatBreakdown?.filter((p) => p.votes > 0).length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setTab("profile")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === "profile"
                  ? "bg-[#0B1B3B] text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              मेरी प्रोफाइल संपादित करें
            </button>
          </div>
        </div>

        {/* Live Stats */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <BarChart3 className="h-4 w-4 text-blue-600" />
              मेरे वैध वोट
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#0B1B3B]">
              {data.stats.candidateVotes.toLocaleString("en-IN")}
            </p>
            <p className="text-[11px] text-slate-400">वोट शेयर: {data.stats.voteShare}%</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <MessageCircleQuestion className="h-4 w-4 text-indigo-600" />
              कुल सवाल
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#0B1B3B]">
              {data.stats.totalQuestions}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Clock className="h-4 w-4 text-amber-500" />
              जवाब लंबित
            </p>
            <p className="mt-2 text-2xl font-extrabold text-amber-600">
              {data.stats.pendingQuestions}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              जवाब दिए गए
            </p>
            <p className="mt-2 text-2xl font-extrabold text-emerald-600">
              {data.stats.answeredQuestions}
            </p>
          </div>
        </div>

        {/* Tab 1: Public Questions & Reply */}
        {tab === "questions" && (
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold text-[#0B1B3B]">
              जनता द्वारा पूछे गए सवाल (जवाब देने पर पूछने वाले को तुरंत नोटिफिकेशन जाएगा)
            </h2>
            {data.questions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                अभी तक किसी नागरिक ने सवाल नहीं पूछा है।
              </div>
            ) : (
              data.questions.map((q) => (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{q.askerName || "नागरिक"}</span>
                      <span className="text-slate-400">• {formatISTDateTime(q.createdAt)}</span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        q.status === "ANSWERED"
                          ? "bg-emerald-50 text-emerald-700"
                          : q.status === "HIDDEN"
                            ? "bg-slate-100 text-slate-500"
                            : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {q.status === "ANSWERED"
                        ? "जवाब दिया गया"
                        : q.status === "HIDDEN"
                          ? "छिपाया गया"
                          : "जवाब लंबित"}
                    </span>
                  </div>

                  <p className="text-sm font-bold text-[#0B1B3B]">प्र. {q.questionText}</p>

                  {q.status !== "HIDDEN" && (
                    <div className="space-y-2 pt-1">
                      <textarea
                        rows={2}
                        value={replyDrafts[q.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder="यहाँ अपना जवाब लिखें..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleHideQuestion(q.id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100"
                        >
                          <EyeOff className="h-3.5 w-3.5" />
                          छिपाएँ
                        </button>
                        <button
                          type="button"
                          disabled={replyingId === q.id}
                          onClick={() => handleSendReply(q.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                          {replyingId === q.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Send className="h-3.5 w-3.5" />
                          )}
                          जवाब भेजें व नोटिफिकेशन दें
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 1b: Panchayat-Wise Vote Breakdown */}
        {tab === "panchayats" && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-[#0B1B3B]">
                  पंचायत / वार्ड-वार वोट विवरण (Panchayat-Wise Votes)
                </h2>
                <p className="text-xs text-slate-500">
                  जानिए आपको किस पंचायत या वार्ड से कितने वैध वोट प्राप्त हुए हैं।
                </p>
              </div>
              <span className="rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                कुल वैध वोट: {data.stats.candidateVotes.toLocaleString("en-IN")}
              </span>
            </div>

            {!data.panchayatBreakdown || data.panchayatBreakdown.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                इस विधानसभा क्षेत्र के लिए पंचायत सूची अभी एडमिन द्वारा जोड़ी जानी शेष है।
              </div>
            ) : (
              <div className="space-y-2.5">
                {data.panchayatBreakdown.map((p) => (
                  <div
                    key={p.panchayatId}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-bold text-slate-900">
                          {p.nameHi ? `${p.nameHi} (${p.name})` : p.name}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-[#0B1B3B]">
                          {p.votes.toLocaleString("en-IN")} वोट
                        </span>
                        <span className="ml-2 text-[11px] font-semibold text-blue-600">
                          ({p.percentage}%)
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all duration-500"
                        style={{ width: `${Math.max(p.percentage, p.votes > 0 ? 3 : 0)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Self-Manage Profile */}
        {tab === "profile" && (
          <form
            onSubmit={handleSaveProfile}
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 text-xs"
          >
            <h2 className="text-lg font-extrabold text-[#0B1B3B]">
              अपनी प्रोफाइल और सोशल मीडिया विवरण अपडेट करें
            </h2>

            {profileMsg && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 font-bold text-emerald-800">
                {profileMsg}
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <label className="block font-bold text-slate-700">प्रोफाइल फ़ोटो (JPG, PNG, WebP)</label>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                {form.photoUrl && (
                  <img src={form.photoUrl} alt="Preview" className="h-14 w-14 rounded-xl object-cover" />
                )}
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-bold text-slate-700 hover:bg-slate-100">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  फ़ोटो अपलोड करें
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-700">नाम (हिंदी में)</label>
              <input
                value={form.fullNameHi}
                onChange={(e) => setForm({ ...form, fullNameHi: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700">संक्षिप्त परिचय (Short Bio)</label>
              <textarea
                rows={2}
                value={form.shortBio}
                onChange={(e) => setForm({ ...form, shortBio: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700">विस्तृत परिचय (Detailed Bio)</label>
              <textarea
                rows={4}
                value={form.detailedBio}
                onChange={(e) => setForm({ ...form, detailedBio: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="font-bold text-slate-700">शिक्षा (Education)</label>
                <input
                  value={form.education}
                  onChange={(e) => setForm({ ...form, education: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">पेशा (Profession)</label>
                <input
                  value={form.profession}
                  onChange={(e) => setForm({ ...form, profession: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">पूर्व पद (Previous Positions)</label>
                <input
                  value={form.previousPositions}
                  onChange={(e) => setForm({ ...form, previousPositions: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="font-bold text-slate-700">Facebook URL</label>
                <input
                  type="url"
                  placeholder="https://facebook.com/..."
                  value={form.facebookUrl}
                  onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">Instagram URL</label>
                <input
                  type="url"
                  placeholder="https://instagram.com/..."
                  value={form.instagramUrl}
                  onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">X (Twitter) URL</label>
                <input
                  type="url"
                  placeholder="https://x.com/..."
                  value={form.twitterUrl}
                  onChange={(e) => setForm({ ...form, twitterUrl: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B1B3B] px-6 py-3 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              प्रोफाइल सेव करें
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
