"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Edit3, Save, X, ExternalLink, Loader2 } from "lucide-react";

interface ConstituencyRow {
  id: string;
  number: number;
  name: string;
  nameHi: string;
  district: string;
  districtHi: string;
  slug: string;
  category: "GEN" | "SC" | "ST";
  description: string | null;
  descriptionHi: string | null;
  isActive: boolean;
  _count: { candidates: number; votes: number; polls: number; candidateSuggestions: number };
}

export default function AdminConstituenciesPage() {
  const [list, setList] = useState<ConstituencyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<ConstituencyRow | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/constituencies");
    const data = await res.json();
    setList(data.constituencies || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    await fetch("/api/admin/constituencies", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editing.id,
        name: editing.name,
        nameHi: editing.nameHi,
        district: editing.district,
        districtHi: editing.districtHi,
        category: editing.category,
        description: editing.description,
        descriptionHi: editing.descriptionHi,
        isActive: editing.isActive,
      }),
    });
    setSaving(false);
    setEditing(null);
    load();
  }

  const filtered = list.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.nameHi.toLowerCase().includes(q) ||
      c.district.toLowerCase().includes(q) ||
      String(c.number) === q
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1B3B]">All 68 Constituencies</h1>
          <p className="text-sm text-slate-500">Edit official Himachal Pradesh constituency metadata and descriptions.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search constituency or district..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">#</th>
                <th className="px-4 py-3 font-semibold">Constituency</th>
                <th className="px-4 py-3 font-semibold">District</th>
                <th className="px-4 py-3 font-semibold">Candidates</th>
                <th className="px-4 py-3 font-semibold">Valid Votes</th>
                <th className="px-4 py-3 font-semibold">Suggestions</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    Loading 68 constituencies...
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-[#0B1B3B]">{c.number}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{c.nameHi}</p>
                      <p className="text-[11px] text-slate-500">{c.name} (/{c.slug})</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{c.district}</td>
                    <td className="px-4 py-3 font-semibold">{c._count.candidates}</td>
                    <td className="px-4 py-3 font-semibold text-blue-700">{c._count.votes}</td>
                    <td className="px-4 py-3">{c._count.candidateSuggestions}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/constituency/${c.slug}`}
                          target="_blank"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Open public page"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setEditing(c)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 font-bold text-blue-700 hover:bg-blue-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">
                Edit #{editing.number} {editing.name}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Name (English)</label>
                  <input
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Name (Hindi)</label>
                  <input
                    value={editing.nameHi}
                    onChange={(e) => setEditing({ ...editing, nameHi: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">District (EN)</label>
                  <input
                    value={editing.district}
                    onChange={(e) => setEditing({ ...editing, district: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">District (HI)</label>
                  <input
                    value={editing.districtHi}
                    onChange={(e) => setEditing({ ...editing, districtHi: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700">Description (Hindi)</label>
                <textarea
                  rows={2}
                  value={editing.descriptionHi ?? ""}
                  onChange={(e) => setEditing({ ...editing, descriptionHi: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
