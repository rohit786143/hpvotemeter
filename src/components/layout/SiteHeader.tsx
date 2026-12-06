"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Vote, ShieldCheck, Crown } from "lucide-react";
import { VoteMeterLogo } from "@/components/brand/VoteMeterLogo";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "होम", en: "Home" },
  { href: "/constituencies", label: "सभी 68 विधानसभाएं", en: "68 Seats" },
  { href: "/how-it-works", label: "यह कैसे काम करता है", en: "How It Works" },
  { href: "/methodology", label: "पोल पद्धति", en: "Methodology" },
  { href: "/about", label: "हमारे बारे में", en: "About" },
  { href: "/contact", label: "संपर्क", en: "Contact" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-3 sm:h-16 sm:px-6 lg:px-8">
        <Link href="/" className="focus:outline-none">
          <VoteMeterLogo showTagline />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                  active
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-700 hover:bg-slate-100 hover:text-[#0B1B3B]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <NotificationBell />
          <Link
            href="/candidate-portal/login"
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-100"
          >
            <Crown className="h-3.5 w-3.5 text-amber-600" />
            उम्मीदवार लॉगिन
          </Link>
          <Link
            href="/constituencies"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B1B3B] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Vote className="h-4 w-4 text-orange-400" />
            अपनी राय दें
          </Link>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <NotificationBell />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold",
                    active
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <span>{item.label}</span>
                  <span className="text-xs font-normal text-slate-400">{item.en}</span>
                </Link>
              );
            })}
            <Link
              href="/constituencies"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1B3B] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <Vote className="h-4 w-4 text-orange-400" />
              अपनी विधानसभा चुनें
            </Link>
            <Link
              href="/candidate-portal/login"
              onClick={() => setMobileOpen(false)}
              className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-800"
            >
              <Crown className="h-3.5 w-3.5 text-amber-600" />
              उम्मीदवार लॉगिन (Candidate Login)
            </Link>
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Portal
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
