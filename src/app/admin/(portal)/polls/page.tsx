"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Play, Pause, Lock, Plus, Download, ExternalLink, X, Loader2 } from "lucide-react";
import { POLL_STATUS_LABELS, cn, formatISTDateTime } from "@/lib/utils";

interface PollRow {
  id: string;
  constituencyId: string;
  constituency: { id: string; number: number; name: string; nameHi: string; district: string; slug: string };
  title: string;
  titleHi: string;
  startTime: string;
  endTime: string;
  status: "DRAFT" | "ACTIVE" | "PAUSED" | "CLOSED";
  isDemo: boolean;
  _count: { votes: number };
}

interface ConstituencyOption {
  id: string;
  number: number;
  name: string;
  nameHi: string;
}

export default function AdminPollsPage() {
  const [polls, setPolls] = useState<PollRow[]>([]);
  const [constituencies, setConstituencies] = useState<ConstituencyOption[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    constituencyId: "",
    title: "",
    titleHi: "",
    startTime: new Date().toISOString().slice(0, 16),
    endTime: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    status: "ACTIVE",
    isDemo: false,
  });

  async function load() {
    setLoading(true);
    const [pRes, cRes] = await Promise.all([
      fetch(`/api/admin/polls?status=${statusFilter}`),
      fetch("/api/admin/constituencies"),
    ]);
    const pData = await pRes.json();
    const cData = await cRes.json();
    setPolls(pData.polls || []);
    setConstituencies(cData.constituencies || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [statusFilter]);

  async function updatePollStatus(id: string, status: string) {
    await fetch(`/api/admin/polls/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    await fetch("/api/admin/polls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString(),
      }),
    });
    setCreating(false);
    setCreateOpen(false);
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1B3B]">Poll Management</h1>
          <p className="text-sm text-slate-500">
            Start, pause, close, reopen, or create new opinion poll periods for any constituency (IST display, UTC stored).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
          >
            <option value="ALL">All Polls</option>
            <option value="ACTIVE">Active</option>
            <option value="PAUSED">Paused</option>
            <option value="CLOSED">Closed</option>
            <option value="DRAFT">Draft</option>
          </select>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1B3B] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Create Poll
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Constituency</th>
                <th className="px-4 py-3 font-semibold">Poll Title</th>
                <th className="px-4 py-3 font-semibold">Schedule (IST)</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Votes</th>
                <th className="px-4 py-3 font-semibold text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Loading polls...
                  </td>
                </tr>
              ) : (
                polls.map((p) => {
                  const pMeta = POLL_STATUS_LABELS[p.status] ?? POLL_STATUS_LABELS.DRAFT;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-slate-900">
                        #{p.constituency.number} {p.constituency.name}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{p.title}</p>
                        {p.isDemo && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            DEMO / TEST ONLY
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[11px] text-slate-500">
                        <div>Start: {formatISTDateTime(p.startTime)}</div>
                        <div>End: {formatISTDateTime(p.endTime)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn("rounded-full border px-2.5 py-0.5 text-[10px] font-bold", pMeta.color)}>
                          {pMeta.en}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-extrabold text-blue-700">{p._count.votes}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {p.status !== "ACTIVE" && (
                            <button
                              type="button"
                              onClick={() => updatePollStatus(p.id, "ACTIVE")}
                              className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                              title="Start / Reopen Poll"
                            >
                              <Play className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {p.status === "ACTIVE" && (
                            <button
                              type="button"
                              onClick={() => updatePollStatus(p.id, "PAUSED")}
                              className="rounded-lg bg-amber-50 p-1.5 text-amber-700 hover:bg-amber-100"
                              title="Pause Poll"
                            >
                              <Pause className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {p.status !== "CLOSED" && (
                            <button
                              type="button"
                              onClick={() => updatePollStatus(p.id, "CLOSED")}
                              className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                              title="Close Poll"
                            >
                              <Lock className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <a
                            href={`/api/admin/reports/export?format=csv&type=candidates&constituencyId=${p.constituencyId}`}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                            title="Export CSV"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </a>
                          <Link
                            href={`/constituency/${p.constituency.slug}`}
                            target="_blank"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                            title="View Live Poll"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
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

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">Create New Poll</h2>
              <button type="button" onClick={() => setCreateOpen(false)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700">Constituency *</label>
                <select
                  required
                  value={form.constituencyId}
                  onChange={(e) => {
                    const c = constituencies.find((x) => x.id === e.target.value);
                    setForm({
                      ...form,
                      constituencyId: e.target.value,
                      title: c ? `${c.name} Opinion Poll 2027 (Round 2)` : "",
                      titleHi: c ? `${c.nameHi} विधानसभा – Opinion Poll 2027` : "",
                    });
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="">Select Constituency...</option>
                  {constituencies.map((c) => (
                    <option key={c.id} value={c.id}>
                      #{c.number} {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700">Title (English) *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">Title (Hindi) *</label>
                <input
                  required
                  value={form.titleHi}
                  onChange={(e) => setForm({ ...form, titleHi: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Start Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">End Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 font-bold text-amber-800">
                <input
                  type="checkbox"
                  checked={form.isDemo}
                  onChange={(e) => setForm({ ...form, isDemo: e.target.checked })}
                />
                Mark as Demo/Test Poll (kept completely separate from public results)
              </label>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 font-bold text-white hover:bg-blue-700"
                >
                  {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create Poll
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
