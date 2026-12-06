"use client";

import React, { useEffect, useState } from "react";
import { Plus, Upload, Edit3, Trash2, CheckCircle2, Eye, EyeOff, X, Loader2, Crown } from "lucide-react";
import { CANDIDATE_STATUS_LABELS, cn } from "@/lib/utils";

interface CandidateRow {
  id: string;
  slug: string;
  fullName: string;
  fullNameHi: string | null;
  constituencyId: string;
  constituency: { id: string; number: number; name: string; nameHi: string; slug: string };
  partyId: string | null;
  party: { id: string; name: string; shortCode: string; colorHex: string } | null;
  customPartyName: string | null;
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
  isPremium: boolean;
  loginEmail: string | null;
  status: string;
  isVerified: boolean;
  isPublished: boolean;
  isArchived: boolean;
  _count: { votes: number };
}

interface PartyOption {
  id: string;
  name: string;
  shortCode: string;
}

interface ConstituencyOption {
  id: string;
  number: number;
  name: string;
  district: string;
}

const EMPTY_FORM = {
  id: "",
  fullName: "",
  fullNameHi: "",
  constituencyId: "",
  partyId: "",
  customPartyName: "",
  photoUrl: "",
  thumbnailUrl: "",
  shortBio: "",
  detailedBio: "",
  education: "",
  profession: "",
  previousPositions: "",
  facebookUrl: "",
  instagramUrl: "",
  twitterUrl: "",
  isPremium: false,
  loginEmail: "",
  loginPassword: "",
  status: "VOTE_METER_LISTED",
  isVerified: false,
  isPublished: true,
};

export default function AdminCandidatesPage() {
  const [candidates, setCandidates] = useState<CandidateRow[]>([]);
  const [parties, setParties] = useState<PartyOption[]>([]);
  const [constituencies, setConstituencies] = useState<ConstituencyOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [hindiManuallyEdited, setHindiManuallyEdited] = useState(false);
  const [transliterating, setTransliterating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function autoConvertToHindi(englishText: string, force = false) {
    const trimmed = englishText.trim();
    if (!trimmed) {
      if (!hindiManuallyEdited || force) {
        setForm((prev) => ({ ...prev, fullNameHi: "" }));
      }
      return;
    }
    if (hindiManuallyEdited && !force) return;
    setTransliterating(true);
    try {
      const res = await fetch(`/api/admin/transliterate?text=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (res.ok && typeof data.hindi === "string") {
        setForm((prev) => ({ ...prev, fullNameHi: data.hindi }));
      }
    } catch {
      // ignore
    } finally {
      setTransliterating(false);
    }
  }

  useEffect(() => {
    if (!modalOpen || hindiManuallyEdited) return;
    const text = form.fullName.trim();
    if (!text) return;
    const timer = setTimeout(() => {
      autoConvertToHindi(text);
    }, 350);
    return () => clearTimeout(timer);
  }, [form.fullName, modalOpen, hindiManuallyEdited]);

  async function loadAll() {
    setLoading(true);
    const [candRes, constRes] = await Promise.all([
      fetch(`/api/admin/candidates?search=${encodeURIComponent(search)}`),
      fetch("/api/admin/constituencies"),
    ]);
    const candData = await candRes.json();
    const constData = await constRes.json();
    setCandidates(candData.candidates || []);
    setParties(candData.parties || []);
    setConstituencies(constData.constituencies || []);
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Image upload failed");
    } else {
      setForm((prev) => ({
        ...prev,
        photoUrl: data.photoUrl,
        thumbnailUrl: data.thumbnailUrl,
      }));
    }
    setUploading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const isEdit = Boolean(form.id);
    const url = isEdit ? `/api/admin/candidates/${form.id}` : "/api/admin/candidates";
    const method = isEdit ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: form.fullName,
        fullNameHi: form.fullNameHi || null,
        constituencyId: form.constituencyId,
        partyId: form.partyId || null,
        customPartyName: form.customPartyName || null,
        photoUrl: form.photoUrl || null,
        thumbnailUrl: form.thumbnailUrl || null,
        shortBio: form.shortBio || null,
        detailedBio: form.detailedBio || null,
        education: form.education || null,
        profession: form.profession || null,
        previousPositions: form.previousPositions || null,
        facebookUrl: form.facebookUrl || null,
        instagramUrl: form.instagramUrl || null,
        twitterUrl: form.twitterUrl || null,
        isPremium: form.isPremium,
        loginEmail: form.loginEmail || null,
        ...(form.loginPassword ? { loginPassword: form.loginPassword } : {}),
        status: form.status,
        isVerified: form.isVerified,
        isPublished: form.isPublished,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error || "Failed to save candidate");
      return;
    }
    setModalOpen(false);
    setForm(EMPTY_FORM);
    loadAll();
  }

  async function togglePublish(c: CandidateRow) {
    await fetch(`/api/admin/candidates/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !c.isPublished }),
    });
    loadAll();
  }

  async function togglePremium(c: CandidateRow) {
    await fetch(`/api/admin/candidates/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPremium: !c.isPremium }),
    });
    loadAll();
  }

  async function handleDelete(c: CandidateRow) {
    if (!confirm(`Delete or archive candidate "${c.fullName}"?`)) return;
    await fetch(`/api/admin/candidates/${c.id}`, { method: "DELETE" });
    loadAll();
  }

  function openEdit(c: CandidateRow) {
    setForm({
      id: c.id,
      fullName: c.fullName,
      fullNameHi: c.fullNameHi || "",
      constituencyId: c.constituencyId,
      partyId: c.partyId || "",
      customPartyName: c.customPartyName || "",
      photoUrl: c.photoUrl || "",
      thumbnailUrl: c.thumbnailUrl || "",
      shortBio: c.shortBio || "",
      detailedBio: c.detailedBio || "",
      education: c.education || "",
      profession: c.profession || "",
      previousPositions: c.previousPositions || "",
      facebookUrl: c.facebookUrl || "",
      instagramUrl: c.instagramUrl || "",
      twitterUrl: c.twitterUrl || "",
      isPremium: Boolean(c.isPremium),
      loginEmail: c.loginEmail || "",
      loginPassword: "",
      status: c.status,
      isVerified: c.isVerified,
      isPublished: c.isPublished,
    });
    setHindiManuallyEdited(Boolean(c.fullNameHi));
    setModalOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1B3B]">Candidate Management</h1>
          <p className="text-sm text-slate-500">
            Add, edit, verify, upload photographs, and publish candidates across all 68 constituencies.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY_FORM);
            setHindiManuallyEdited(false);
            setError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B1B3B] px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Add Candidate
        </button>
      </div>

      <div className="flex gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search candidate by name..."
          className="w-full max-w-sm rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
        />
        <button
          type="button"
          onClick={loadAll}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          Search
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Candidate</th>
                <th className="px-4 py-3 font-semibold">Constituency</th>
                <th className="px-4 py-3 font-semibold">Party</th>
                <th className="px-4 py-3 font-semibold">Premium</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Votes</th>
                <th className="px-4 py-3 font-semibold">Published</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    Loading candidates...
                  </td>
                </tr>
              ) : candidates.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No candidates listed yet. Click &ldquo;Add Candidate&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                candidates.map((c) => {
                  const sMeta = CANDIDATE_STATUS_LABELS[c.status] ?? CANDIDATE_STATUS_LABELS.VOTE_METER_LISTED;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {c.photoUrl ? (
                            <img src={c.photoUrl} alt={c.fullName} className="h-9 w-9 rounded-lg object-cover" />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-200 font-bold text-slate-600">
                              {c.fullName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-slate-900 flex items-center gap-1">
                              {c.fullName}
                              {c.isVerified && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                            </p>
                            {c.fullNameHi && <p className="text-[11px] text-slate-500">{c.fullNameHi}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium">
                        #{c.constituency.number} {c.constituency.name}
                      </td>
                      <td className="px-4 py-3">{c.party?.shortCode ?? c.customPartyName ?? "IND"}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => togglePremium(c)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition",
                            c.isPremium
                              ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                              : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                          )}
                          title="Toggle Premium Feature (Bio, Profile, Social Links, Q&A & Login)"
                        >
                          <Crown className="h-3 w-3" />
                          {c.isPremium ? "Premium ON" : "Normal"}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-bold", sMeta.color)}>
                          {sMeta.en}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-blue-700">{c._count.votes}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => togglePublish(c)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                            c.isPublished
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          )}
                        >
                          {c.isPublished ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                          {c.isPublished ? "Published" : "Hidden"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            className="rounded-lg bg-blue-50 p-1.5 text-blue-700 hover:bg-blue-100"
                            title="Edit"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(c)}
                            className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                            title="Delete / Archive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">
                {form.id ? "Edit Candidate Profile" : "Add New Candidate"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-bold text-slate-700">Full Name (English) *</label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="e.g. Prakash Chaudhary"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700">
                      Full Name (Hindi){" "}
                      {transliterating && (
                        <span className="ml-1 text-[10px] font-normal text-blue-600">
                          converting...
                        </span>
                      )}
                    </label>
                    {form.fullName.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setHindiManuallyEdited(false);
                          autoConvertToHindi(form.fullName, true);
                        }}
                        className="text-[10px] font-bold text-blue-600 hover:underline"
                      >
                        Auto Hindi
                      </button>
                    )}
                  </div>
                  <input
                    value={form.fullNameHi}
                    onChange={(e) => {
                      setHindiManuallyEdited(e.target.value.trim().length > 0);
                      setForm({ ...form, fullNameHi: e.target.value });
                    }}
                    placeholder="स्वतः हिंदी में लिखा जाएगा (जैसे: प्रकाश चौधरी)"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-bold text-slate-700">Constituency *</label>
                  <select
                    required
                    value={form.constituencyId}
                    onChange={(e) => setForm({ ...form, constituencyId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="">Select Constituency...</option>
                    {constituencies.map((c) => (
                      <option key={c.id} value={c.id}>
                        #{c.number} {c.name} ({c.district})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700">Political Party</label>
                  <select
                    value={form.partyId}
                    onChange={(e) => setForm({ ...form, partyId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="">Independent / Custom</option>
                    {parties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.shortCode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Photo Upload */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <label className="block font-bold text-slate-700">
                  Candidate Photograph (JPG, PNG, WebP – Max 5MB)
                </label>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {form.photoUrl && (
                    <img src={form.photoUrl} alt="Preview" className="h-14 w-14 rounded-xl object-cover" />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3.5 py-2 font-bold text-slate-700 hover:bg-slate-100">
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    {uploading ? "Uploading..." : "Upload Photo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    placeholder="Or paste verified image URL"
                    value={form.photoUrl}
                    onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700">Short Biography</label>
                <textarea
                  rows={2}
                  value={form.shortBio}
                  onChange={(e) => setForm({ ...form, shortBio: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700">Detailed Biography (Optional)</label>
                <textarea
                  rows={3}
                  value={form.detailedBio}
                  onChange={(e) => setForm({ ...form, detailedBio: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="font-bold text-slate-700">Education (Optional)</label>
                  <input
                    value={form.education}
                    onChange={(e) => setForm({ ...form, education: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Profession (Optional)</label>
                  <input
                    value={form.profession}
                    onChange={(e) => setForm({ ...form, profession: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Previous Positions (Optional)</label>
                  <input
                    value={form.previousPositions}
                    onChange={(e) => setForm({ ...form, previousPositions: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="font-bold text-slate-700">Facebook Profile URL</label>
                  <input
                    type="url"
                    placeholder="https://facebook.com/..."
                    value={form.facebookUrl}
                    onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Instagram Profile URL</label>
                  <input
                    type="url"
                    placeholder="https://instagram.com/..."
                    value={form.instagramUrl}
                    onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">X (Twitter) Profile URL</label>
                  <input
                    type="url"
                    placeholder="https://x.com/..."
                    value={form.twitterUrl}
                    onChange={(e) => setForm({ ...form, twitterUrl: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Premium Feature & Candidate Login Credentials */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs font-extrabold text-amber-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isPremium}
                      onChange={(e) => setForm({ ...form, isPremium: e.target.checked })}
                      className="h-4 w-4 rounded border-amber-400 text-amber-600"
                    />
                    <Crown className="h-4 w-4 text-amber-600" />
                    Enable Premium Candidate Feature (Profile, Bio, Social Links, Q&A & Dashboard Login)
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="font-bold text-slate-700">Candidate Login ID (Email / Username)</label>
                    <input
                      type="text"
                      placeholder="e.g. jairam@votemeter.in"
                      value={form.loginEmail}
                      onChange={(e) => setForm({ ...form, loginEmail: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700">
                      {form.id ? "New Password (leave blank to keep)" : "Candidate Login Password"}
                    </label>
                    <input
                      type="password"
                      minLength={6}
                      placeholder="Min 6 characters"
                      value={form.loginPassword}
                      onChange={(e) => setForm({ ...form, loginPassword: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="font-bold text-slate-700">Status Label</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="VOTE_METER_LISTED">Vote Meter Listed</option>
                    <option value="ADMIN_APPROVED">Admin Approved</option>
                    <option value="PUBLICLY_SUGGESTED">Publicly Suggested</option>
                    <option value="OFFICIALLY_ANNOUNCED">Officially Announced</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 pt-5 font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isVerified}
                    onChange={(e) => setForm({ ...form, isVerified: e.target.checked })}
                  />
                  Mark Profile Verified
                </label>
                <label className="flex items-center gap-2 pt-5 font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  />
                  Published on Website
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 font-bold text-white hover:bg-blue-700"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {form.id ? "Update Candidate" : "Create Candidate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
