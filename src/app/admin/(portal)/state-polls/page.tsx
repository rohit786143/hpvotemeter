"use client";

import React, { useEffect, useState } from "react";
import { Crown, Landmark, Plus, Trash2, Upload, Eye, EyeOff, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatePollOptionRow {
  id: string;
  label: string;
  labelHi: string;
  partyTag: string | null;
  photoUrl: string | null;
  colorHex: string;
  displayOrder: number;
  isActive: boolean;
  _count: { votes: number };
}

interface StatePollRow {
  id: string;
  slug: string;
  title: string;
  titleHi: string;
  descriptionHi: string | null;
  status: "DRAFT" | "ACTIVE" | "PAUSED" | "CLOSED";
  options: StatePollOptionRow[];
  _count: { votes: number };
}

export default function AdminStatePollsPage() {
  const [polls, setPolls] = useState<StatePollRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [addPollId, setAddPollId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    label: "",
    labelHi: "",
    partyTag: "",
    photoUrl: "",
    colorHex: "#2563EB",
    displayOrder: 10,
  });
  const [hiEdited, setHiEdited] = useState(false);

  useEffect(() => {
    if (!addPollId || hiEdited || !form.label.trim()) return;
    const timer = setTimeout(() => {
      fetch(`/api/admin/transliterate?text=${encodeURIComponent(form.label.trim())}`)
        .then((r) => r.json())
        .then((d) => {
          if (d?.hindi) setForm((prev) => ({ ...prev, labelHi: d.hindi }));
        })
        .catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [form.label, addPollId, hiEdited]);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/state-polls");
    const data = await res.json();
    setPolls(data.polls || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok && data.photoUrl) {
      setForm((prev) => ({ ...prev, photoUrl: data.photoUrl }));
    }
    setUploading(false);
  }

  async function handleAddOption(e: React.FormEvent) {
    e.preventDefault();
    if (!addPollId) return;
    setSaving(true);
    await fetch("/api/admin/state-polls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        statePollId: addPollId,
        label: form.label,
        labelHi: form.labelHi,
        partyTag: form.partyTag || null,
        photoUrl: form.photoUrl || null,
        colorHex: form.colorHex,
        displayOrder: Number(form.displayOrder) || 0,
      }),
    });
    setSaving(false);
    setAddPollId(null);
    setForm({ label: "", labelHi: "", partyTag: "", photoUrl: "", colorHex: "#2563EB", displayOrder: 10 });
    load();
  }

  async function toggleOption(opt: StatePollOptionRow) {
    await fetch(`/api/admin/state-polls/${opt.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !opt.isActive }),
    });
    load();
  }

  async function deleteOption(opt: StatePollOptionRow) {
    if (!confirm(`Remove option "${opt.labelHi}"?`)) return;
    await fetch(`/api/admin/state-polls/${opt.id}`, { method: "DELETE" });
    load();
  }

  async function togglePollStatus(poll: StatePollRow) {
    const nextStatus = poll.status === "ACTIVE" ? "CLOSED" : "ACTIVE";
    await fetch("/api/admin/state-polls", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ statePollId: poll.id, status: nextStatus }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1B3B]">
          CM Choice & 2027 Government Polls
        </h1>
        <p className="text-sm text-slate-500">
          Manage options for &ldquo;कौन बनेगा मुख्यमंत्री?&rdquo; and &ldquo;2027 में हिमाचल में किसकी सरकार बनेगी?&rdquo; shown on all 68 Vidhan Sabha pages.
        </p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-400">Loading state polls...</div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {polls.map((poll) => {
            const isCm = poll.slug === "cm-choice-2027";
            return (
              <div
                key={poll.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white",
                        isCm ? "bg-orange-500" : "bg-[#0B1B3B]"
                      )}
                    >
                      {isCm ? <Crown className="h-5 w-5" /> : <Landmark className="h-5 w-5" />}
                    </span>
                    <div>
                      <h2 className="text-base font-extrabold text-[#0B1B3B]">{poll.titleHi}</h2>
                      <p className="text-xs text-slate-500">
                        Total Valid Votes: <strong>{poll._count.votes}</strong> • Status:{" "}
                        <strong>{poll.status}</strong>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => togglePollStatus(poll)}
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-xs font-bold",
                        poll.status === "ACTIVE"
                          ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      )}
                    >
                      {poll.status === "ACTIVE" ? "Close Poll" : "Activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddPollId(poll.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0B1B3B] px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Option
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                  {poll.options.map((opt) => (
                    <div
                      key={opt.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        {opt.photoUrl ? (
                          <img
                            src={opt.photoUrl}
                            alt={opt.label}
                            className="h-8 w-8 rounded-full object-cover"
                          />
                        ) : (
                          <span
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-[10px] font-extrabold text-white"
                            style={{ backgroundColor: opt.colorHex }}
                          >
                            {opt.partyTag || opt.label.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <div>
                          <p className="font-bold text-slate-900">{opt.labelHi}</p>
                          <p className="text-[11px] text-slate-500">
                            {opt.label} {opt.partyTag ? `• ${opt.partyTag}` : ""} •{" "}
                            <strong className="text-blue-700">{opt._count.votes} votes</strong>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleOption(opt)}
                          className={cn(
                            "rounded-lg p-1.5",
                            opt.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-400"
                          )}
                          title={opt.isActive ? "Active (click to hide)" : "Hidden (click to show)"}
                        >
                          {opt.isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteOption(opt)}
                          className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                          title="Delete option"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {addPollId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">Add New Poll Option</h2>
              <button type="button" onClick={() => setAddPollId(null)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddOption} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700">Name / Option (English) *</label>
                <input
                  required
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  placeholder="e.g. Anurag Thakur"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">Name / Option (Hindi – Auto) *</label>
                <input
                  required
                  value={form.labelHi}
                  onChange={(e) => {
                    setHiEdited(e.target.value.trim().length > 0);
                    setForm({ ...form, labelHi: e.target.value });
                  }}
                  placeholder="स्वतः हिंदी में लिखा जाएगा (जैसे: अनुराग ठाकुर)"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Party Tag (Optional)</label>
                  <input
                    value={form.partyTag}
                    onChange={(e) => setForm({ ...form, partyTag: e.target.value })}
                    placeholder="BJP / INC / AAP / DP"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Bar Color</label>
                  <input
                    type="color"
                    value={form.colorHex}
                    onChange={(e) => setForm({ ...form, colorHex: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-1 py-1"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700">Photo (Optional)</label>
                <div className="mt-1 flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-700">
                    {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                    Upload
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  <input
                    value={form.photoUrl}
                    onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                    placeholder="Photo URL"
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setAddPollId(null)}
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
                  Add Option
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
