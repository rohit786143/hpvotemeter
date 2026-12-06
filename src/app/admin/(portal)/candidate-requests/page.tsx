"use client";

import React, { useEffect, useState } from "react";
import {
  Eye,
  CheckCircle2,
  XCircle,
  ShieldQuestion,
  GitMerge,
  BookmarkCheck,
  X,
  Loader2,
  Upload,
} from "lucide-react";
import { SUGGESTION_STATUS_LABELS, cn, formatISTDateTime } from "@/lib/utils";

interface SuggestionItem {
  id: string;
  constituencyId: string;
  constituency: { id: string; number: number; name: string; nameHi: string; district: string; slug: string };
  displayName: string;
  partyName: string | null;
  uniqueRequestCount: number;
  status: string;
  adminNotes: string | null;
  firstSuggestedAt: string;
  latestSuggestedAt: string;
  approvedCandidate: { id: string; fullName: string; slug: string } | null;
  requests: Array<{
    id: string;
    requesterName: string | null;
    partyName: string | null;
    reason: string | null;
    createdAt: string;
  }>;
}

interface PartyOption {
  id: string;
  name: string;
  shortCode: string;
}

export default function AdminCandidateRequestsPage() {
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [parties, setParties] = useState<PartyOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("count");
  const [detailItem, setDetailItem] = useState<SuggestionItem | null>(null);
  const [approveItem, setApproveItem] = useState<SuggestionItem | null>(null);
  const [approveForm, setApproveForm] = useState({
    fullName: "",
    fullNameHi: "",
    partyId: "",
    customPartyName: "",
    photoUrl: "",
    shortBio: "",
    status: "ADMIN_APPROVED",
    isPublished: true,
    adminNotes: "",
  });
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    const [sugRes, candRes] = await Promise.all([
      fetch(`/api/admin/suggestions?status=${statusFilter}&sort=${sortBy}`),
      fetch("/api/admin/candidates"),
    ]);
    const sugData = await sugRes.json();
    const candData = await candRes.json();
    setSuggestions(sugData.suggestions || []);
    setParties(candData.parties || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [statusFilter, sortBy]);

  async function runAction(id: string, action: string, extra: Record<string, unknown> = {}) {
    setSubmitting(true);
    await fetch(`/api/admin/suggestions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
    });
    setSubmitting(false);
    setApproveItem(null);
    setDetailItem(null);
    load();
  }

  function openApprove(s: SuggestionItem) {
    setApproveForm({
      fullName: s.displayName,
      fullNameHi: "",
      partyId: "",
      customPartyName: s.partyName || "",
      photoUrl: "",
      shortBio: "",
      status: "ADMIN_APPROVED",
      isPublished: true,
      adminNotes: "",
    });
    setApproveItem(s);
    if (s.displayName.trim()) {
      fetch(`/api/admin/transliterate?text=${encodeURIComponent(s.displayName.trim())}`)
        .then((r) => r.json())
        .then((d) => {
          if (d?.hindi) {
            setApproveForm((prev) => ({ ...prev, fullNameHi: prev.fullNameHi || d.hindi }));
          }
        })
        .catch(() => {});
    }
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setApproveForm((prev) => ({ ...prev, photoUrl: data.photoUrl }));
    }
    setUploading(false);
  }

  async function handleMerge(s: SuggestionItem) {
    const targetId = prompt(
      `Enter the Target Suggestion ID to merge "${s.displayName}" into (same constituency):`
    );
    if (!targetId) return;
    await runAction(s.id, "MERGE_DUPLICATE", { targetSuggestionId: targetId.trim() });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1B3B]">Candidate Requests</h1>
          <p className="text-sm text-slate-500">
            Review grouped public candidate suggestions. Suggestions are never auto-approved.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending Verification</option>
            <option value="VERIFICATION_REQUESTED">Verification Requested</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="ALREADY_LISTED">Already Listed</option>
            <option value="MERGED">Merged Duplicate</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
          >
            <option value="count">Highest Unique Requests</option>
            <option value="newest">Newest Requests</option>
            <option value="constituency">By Constituency</option>
            <option value="pending">Pending First</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Constituency</th>
                <th className="px-4 py-3 font-semibold">Suggested Candidate</th>
                <th className="px-4 py-3 font-semibold">Party</th>
                <th className="px-4 py-3 font-semibold">Unique Requests</th>
                <th className="px-4 py-3 font-semibold">First / Latest (IST)</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Loading candidate requests...
                  </td>
                </tr>
              ) : suggestions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No candidate suggestions match the selected filters.
                  </td>
                </tr>
              ) : (
                suggestions.map((s) => {
                  const sMeta = SUGGESTION_STATUS_LABELS[s.status] ?? SUGGESTION_STATUS_LABELS.PENDING;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-800">
                        #{s.constituency.number} {s.constituency.name}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{s.displayName}</p>
                        <p className="text-[10px] text-slate-400 font-mono">ID: {s.id.slice(0, 10)}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{s.partyName || "—"}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-extrabold text-blue-700">
                          {s.uniqueRequestCount}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-slate-500">
                        <div>First: {formatISTDateTime(s.firstSuggestedAt)}</div>
                        <div>Latest: {formatISTDateTime(s.latestSuggestedAt)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-bold", sMeta.color)}>
                          {sMeta.en}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailItem(s)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                            title="View Details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          {s.status !== "APPROVED" && (
                            <button
                              type="button"
                              onClick={() => openApprove(s)}
                              className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                              title="Approve & Publish Candidate"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => runAction(s.id, "REQUEST_VERIFICATION")}
                            className="rounded-lg bg-sky-50 p-1.5 text-sky-700 hover:bg-sky-100"
                            title="Request Verification"
                          >
                            <ShieldQuestion className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMerge(s)}
                            className="rounded-lg bg-purple-50 p-1.5 text-purple-700 hover:bg-purple-100"
                            title="Merge Duplicate"
                          >
                            <GitMerge className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => runAction(s.id, "MARK_ALREADY_LISTED")}
                            className="rounded-lg bg-slate-100 p-1.5 text-slate-700 hover:bg-slate-200"
                            title="Mark Already Listed"
                          >
                            <BookmarkCheck className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => runAction(s.id, "REJECT")}
                            className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                            title="Reject"
                          >
                            <XCircle className="h-3.5 w-3.5" />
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

      {/* View Details Modal */}
      {detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-[#0B1B3B]">{detailItem.displayName}</h2>
                <p className="text-xs text-slate-500">
                  #{detailItem.constituency.number} {detailItem.constituency.name} •{" "}
                  {detailItem.uniqueRequestCount} unique requests
                </p>
              </div>
              <button type="button" onClick={() => setDetailItem(null)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              <p className="text-xs font-bold text-slate-700">Individual Requester Submissions:</p>
              {detailItem.requests.map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span className="font-bold text-slate-800">{r.requesterName || "Anonymous"}</span>
                    <span>{formatISTDateTime(r.createdAt)}</span>
                  </div>
                  {r.partyName && <p className="mt-1 text-slate-600">Party: {r.partyName}</p>}
                  {r.reason && <p className="mt-1 text-slate-700">{r.reason}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Approve & Create Candidate Modal */}
      {approveItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-[#0B1B3B]">Approve & Publish Candidate</h2>
                <p className="text-xs text-slate-500">
                  Constituency: #{approveItem.constituency.number} {approveItem.constituency.name}
                </p>
              </div>
              <button type="button" onClick={() => setApproveItem(null)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(approveItem.id, "APPROVE", {
                  constituencyId: approveItem.constituencyId,
                  ...approveForm,
                  partyId: approveForm.partyId || null,
                });
              }}
              className="mt-4 space-y-3 text-xs"
            >
              <div>
                <label className="font-bold text-slate-700">Candidate Full Name (EN) *</label>
                <input
                  required
                  value={approveForm.fullName}
                  onChange={(e) => setApproveForm({ ...approveForm, fullName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">Candidate Name (Hindi)</label>
                <input
                  value={approveForm.fullNameHi}
                  onChange={(e) => setApproveForm({ ...approveForm, fullNameHi: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Political Party</label>
                  <select
                    value={approveForm.partyId}
                    onChange={(e) => setApproveForm({ ...approveForm, partyId: e.target.value })}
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
                <div>
                  <label className="font-bold text-slate-700">Custom Party Name</label>
                  <input
                    value={approveForm.customPartyName}
                    onChange={(e) => setApproveForm({ ...approveForm, customPartyName: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700">Candidate Photo</label>
                <div className="mt-1 flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-700">
                    {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                    Upload
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                  <input
                    value={approveForm.photoUrl}
                    onChange={(e) => setApproveForm({ ...approveForm, photoUrl: e.target.value })}
                    placeholder="Photo URL"
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700">Short Biography</label>
                <textarea
                  rows={2}
                  value={approveForm.shortBio}
                  onChange={(e) => setApproveForm({ ...approveForm, shortBio: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={approveForm.isPublished}
                  onChange={(e) => setApproveForm({ ...approveForm, isPublished: e.target.checked })}
                />
                Publish immediately on constituency page
              </label>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setApproveItem(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white hover:bg-emerald-700"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Approve & Publish Candidate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
