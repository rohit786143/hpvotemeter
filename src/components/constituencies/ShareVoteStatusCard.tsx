"use client";

import React, { useMemo, useState } from "react";
import { Share2, Download, Check, Sparkles, Copy } from "lucide-react";
import type { ConstituencyCandidateItem } from "./ConstituencyInteractiveSection";
import { cn } from "@/lib/utils";

interface ShareVoteStatusCardProps {
  constituency: {
    number: number;
    name: string;
    nameHi: string;
    district: string;
    districtHi: string;
    slug: string;
  };
  candidates: ConstituencyCandidateItem[];
  totalVotes: number;
  variant?: "inline" | "post-vote";
  onClose?: () => void;
}

export function ShareVoteStatusCard({
  constituency,
  totalVotes,
  variant = "inline",
  onClose,
}: ShareVoteStatusCardProps) {
  const [toast, setToast] = useState<string | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);

  // Single unified HD poster URL used BOTH on the website preview AND in WhatsApp/FB/X OpenGraph!
  const posterImageUrl = `/constituency/${constituency.slug}/opengraph-image?v=${totalVotes}`;

  const pageUrl = useMemo(() => {
    const base =
      typeof window !== "undefined" && window.location.origin
        ? `${window.location.origin}/constituency/${constituency.slug}`
        : `https://hpvotemeter.in/constituency/${constituency.slug}`;
    return `${base}?v=${totalVotes}`;
  }, [constituency.slug, totalVotes]);

  const shareCaption = useMemo(() => {
    return (
      `🗳️ मैंने वोट कर दिया — अब आपकी बारी! 🔥\n` +
      `📍 #${constituency.number} ${constituency.nameHi} विधानसभा (जिला ${constituency.districtHi}) – लाइव ओपिनियन पोल 2027\n` +
      `📊 कुल वैध वोट: ${totalVotes.toLocaleString("en-IN")} | जानिए आपके क्षेत्र में अभी कौन है आगे!\n` +
      `👇 अभी अपनी राय दर्ज करें:\n${pageUrl}`
    );
  }, [constituency.number, constituency.nameHi, constituency.districtHi, totalVotes, pageUrl]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  function isMobileDevice(): boolean {
    if (typeof navigator === "undefined") return false;
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  }

  async function fetchPosterFile(): Promise<File | null> {
    try {
      const res = await fetch(posterImageUrl, { cache: "no-store" });
      if (!res.ok) return null;
      const blob = await res.blob();
      return new File([blob], `hpvotemeter-${constituency.slug}-live.png`, {
        type: "image/png",
      });
    } catch {
      return null;
    }
  }

  async function downloadPoster() {
    try {
      const res = await fetch(posterImageUrl, { cache: "no-store" });
      if (!res.ok) return;
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = `hpvotemeter-${constituency.slug}-live.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
    } catch {
      // ignore
    }
  }

  async function copyCaptionToClipboard() {
    try {
      await navigator.clipboard.writeText(shareCaption);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2500);
    } catch {
      // ignore
    }
  }

  async function tryMobileNativeImageShare(): Promise<boolean> {
    if (!isMobileDevice()) return false;
    if (typeof navigator === "undefined" || !navigator.share) return false;
    const file = await fetchPosterFile();
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `#${constituency.number} ${constituency.nameHi} – लाइव वोट स्टेटस`,
          text: shareCaption,
        });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  async function handleWhatsAppShare() {
    await copyCaptionToClipboard();
    if (isMobileDevice()) {
      window.open(
        `https://api.whatsapp.com/send?text=${encodeURIComponent(shareCaption)}`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }

    // Desktop / PC: Reuse a single named WhatsApp Web tab instead of opening duplicate tabs every time
    const waWin = window.open(
      `https://web.whatsapp.com/send?text=${encodeURIComponent(shareCaption)}`,
      "hpvotemeter_whatsapp_web"
    );
    if (waWin) waWin.focus();
    showToast(
      "WhatsApp Web खुल गया है (कैप्शन + लिंक भी कॉपी हो गया — पहले से खुले WhatsApp में सीधे Ctrl+V करके भी भेज सकते हैं)!"
    );
  }

  async function handleFacebookShare() {
    await copyCaptionToClipboard();
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}&quote=${encodeURIComponent(shareCaption)}`,
      "_blank",
      "noopener,noreferrer"
    );
    showToast("Facebook शेयर खुल गया है — यही HD पोस्टर अपने आप प्रीव्यू में दिखेगा!");
  }

  async function handleInstagramShare() {
    await copyCaptionToClipboard();
    if (isMobileDevice()) {
      const shared = await tryMobileNativeImageShare();
      if (shared) return;
    }
    await downloadPoster();
    showToast(
      "HD पोस्टर डाउनलोड हो गया और विधानसभा लिंक के साथ कैप्शन कॉपी हो गया — अब Instagram Story/Post पर शेयर करें!"
    );
  }

  async function handleXShare() {
    await copyCaptionToClipboard();
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareCaption)}`,
      "_blank",
      "noopener,noreferrer"
    );
    showToast("X (Twitter) शेयर खुल गया है — यही HD पोस्टर अपने आप प्रीव्यू में दिखेगा!");
  }

  const isPostVote = variant === "post-vote";

  return (
    <div
      className={cn(
        "overflow-hidden rounded-3xl border shadow-md",
        isPostVote
          ? "border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-blue-50 p-4 sm:p-5"
          : "border-orange-200/90 bg-gradient-to-br from-[#FFF7ED] via-white to-[#EFF6FF] p-5 sm:p-6"
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold",
              isPostVote ? "bg-emerald-600 text-white" : "bg-orange-500 text-white"
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isPostVote
              ? "बधाई हो! आपका वोट दर्ज हो गया — अब दोस्तों को शेयर करें"
              : "लाइव वोट स्टेटस पोस्टर शेयर करें (100% गोपनीय)"}
          </span>
          <h3 className="mt-2 text-lg font-black text-[#0B1B3B] sm:text-xl">
            मैंने वोट कर दिया — अब आपकी बारी! 🗳️
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            इस पोस्टर में केवल <strong>{constituency.nameHi} विधानसभा</strong> का वर्तमान लाइव वोट स्टेटस दिखेगा (आपने किसे वोट दिया यह गोपनीय रहेगा)।
          </p>
        </div>

        {isPostVote && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            बंद करें ✕
          </button>
        )}
      </div>

      {/* Unified Live HD Broadcast Poster Preview (100% Identical on Website, WhatsApp, FB & X) */}
      <div className="mt-4 overflow-hidden rounded-2xl border-2 border-slate-200 bg-[#040918] shadow-lg">
        <img
          src={posterImageUrl}
          alt={`${constituency.nameHi} Live Vote Status Poster`}
          className="h-auto w-full object-cover"
        />
      </div>

      {/* Share Platform Buttons: WhatsApp, Facebook, Instagram, X + Download */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        <button
          type="button"
          onClick={handleWhatsAppShare}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-3 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#1EBE5D] cursor-pointer"
        >
          <Share2 className="h-3.5 w-3.5" />
          WhatsApp
        </button>

        <button
          type="button"
          onClick={handleFacebookShare}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] px-3 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#1464CE] cursor-pointer"
        >
          <Share2 className="h-3.5 w-3.5" />
          Facebook
        </button>

        <button
          type="button"
          onClick={handleInstagramShare}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF] px-3 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:opacity-90 cursor-pointer"
        >
          <Share2 className="h-3.5 w-3.5" />
          Instagram
        </button>

        <button
          type="button"
          onClick={handleXShare}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-3 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-slate-800 cursor-pointer"
        >
          <Share2 className="h-3.5 w-3.5" />
          X (Twitter)
        </button>

        <button
          type="button"
          onClick={async () => {
            await downloadPoster();
            await copyCaptionToClipboard();
            showToast("HD पोस्टर डाउनलोड और लिंक के साथ कैप्शन कॉपी हो गया!");
          }}
          className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-extrabold text-slate-800 shadow-2xs transition hover:bg-slate-100 sm:col-span-1 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          डाउनलोड
        </button>
      </div>

      {/* Caption Preview & Copy */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-[11px] text-slate-600">
        <span className="truncate">
          <strong>शेयर लिंक:</strong> {pageUrl}
        </span>
        <button
          type="button"
          onClick={copyCaptionToClipboard}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
        >
          {copiedCaption ? (
            <>
              <Check className="h-3 w-3 text-emerald-600" />
              कैप्शन कॉपी हुआ!
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              कैप्शन + लिंक कॉपी करें
            </>
          )}
        </button>
      </div>

      {toast && (
        <div className="mt-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
          ✅ {toast}
        </div>
      )}
    </div>
  );
}
