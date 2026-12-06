"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  MapPin,
  Users,
  UserPlus,
  Vote,
  BarChart3,
  Fingerprint,
  MessageSquarePlus,
  FileSpreadsheet,
  Settings,
  ShieldCheck,
  ScrollText,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Crown,
} from "lucide-react";
import { VoteMeterLogo } from "@/components/brand/VoteMeterLogo";
import { cn } from "@/lib/utils";
import type { AdminSessionPayload } from "@/lib/auth";

const SIDEBAR_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/constituencies", label: "Constituencies (68)", icon: MapPin },
  { href: "/admin/candidates", label: "Candidates", icon: Users },
  { href: "/admin/candidate-requests", label: "Candidate Requests", icon: UserPlus },
  { href: "/admin/polls", label: "Poll Management", icon: Vote },
  { href: "/admin/state-polls", label: "CM & Govt Polls", icon: Crown },
  { href: "/admin/analytics", label: "Voting Analytics", icon: BarChart3 },
  { href: "/admin/device-records", label: "Device Voting Records", icon: Fingerprint },
  { href: "/admin/suggestions", label: "Suggestion Management", icon: MessageSquarePlus },
  { href: "/admin/reports", label: "Reports (CSV / PDF)", icon: FileSpreadsheet },
  { href: "/admin/settings", label: "Website Settings", icon: Settings },
  { href: "/admin/users", label: "Admin Users & Roles", icon: ShieldCheck },
  { href: "/admin/activity-logs", label: "Activity Logs", icon: ScrollText },
];

export function AdminShell({
  session,
  children,
}: {
  session: AdminSessionPayload;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#07122A] text-slate-300 lg:flex">
        <div className="border-b border-white/10 p-5">
          <Link href="/admin">
            <VoteMeterLogo variant="light" />
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {SIDEBAR_ITEMS.map((item) => {
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition",
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/15 hover:text-rose-200"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative flex w-68 max-w-[82vw] flex-col bg-[#07122A] text-slate-300 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 p-4">
              <VoteMeterLogo variant="light" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {SIDEBAR_ITEMS.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold",
                      active ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-white/10"
                    )}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-white/10 p-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/15"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-700 lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-sm font-extrabold text-[#0B1B3B]">Vote Meter Admin Portal</p>
              <p className="text-[11px] text-slate-500">Himachal Pradesh 2027 Operations</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              View Live Site
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-1.5">
              <div className="text-right leading-tight">
                <p className="text-xs font-bold text-slate-900">{session.name}</p>
                <p className="text-[10px] font-semibold text-blue-700">{session.roleName}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
