"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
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

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(null), 3500);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) {
    t = t.slice(0, -1);
  }
  return `${t}…`;
}

export function ShareVoteStatusCard({
  constituency,
  candidates,
  totalVotes,
  variant = "inline",
  onClose,
}: ShareVoteStatusCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const pageUrl = useMemo(() => {
    const base =
      typeof window !== "undefined" && window.location.origin
        ? `${window.location.origin}/constituency/${constituency.slug}`
        : `https://hpvotemeter.in/constituency/${constituency.slug}`;
    return `${base}?v=${totalVotes}`;
  }, [constituency.slug, totalVotes]);

  // Sort candidates by live votes (NOTA last), take top 4 for crisp 1200x630 landscape poster
  const topCandidates = useMemo(() => {
    const sorted = [...candidates].sort((a, b) => {
      const aNota = a.partyShortCode === "NOTA" ? 1 : 0;
      const bNota = b.partyShortCode === "NOTA" ? 1 : 0;
      if (aNota !== bNota) return aNota - bNota;
      return b.votes - a.votes || a.fullName.localeCompare(b.fullName);
    });
    return sorted.slice(0, 4);
  }, [candidates]);

  const shareCaption = useMemo(() => {
    return (
      `🗳️ मैंने वोट कर दिया — अब आपकी बारी! 🔥\n` +
      `📍 #${constituency.number} ${constituency.nameHi} विधानसभा (जिला ${constituency.districtHi}) – लाइव ओपिनियन पोल 2027\n` +
      `📊 कुल वैध वोट: ${totalVotes.toLocaleString("en-IN")} | जानिए आपके क्षेत्र में अभी कौन है आगे!\n` +
      `👇 अभी अपनी राय दर्ज करें:\n${pageUrl}`
    );
  }, [constituency.number, constituency.nameHi, constituency.districtHi, totalVotes, pageUrl]);

  // Render high-res 1200x630 landscape share image on Canvas
  useEffect(() => {
    let cancelled = false;

    async function renderPoster() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const W = 1200;
      const H = 630;
      canvas.width = W;
      canvas.height = H;

      // 1. Rich Broadcast Navy-to-Indigo Background
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, "#050B1C");
      bgGrad.addColorStop(0.52, "#0B1D42");
      bgGrad.addColorStop(1, "#132E6B");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Ambient saffron & blue glow accents
      const glowLeft = ctx.createRadialGradient(140, 90, 20, 140, 90, 420);
      glowLeft.addColorStop(0, "rgba(37, 99, 235, 0.34)");
      glowLeft.addColorStop(1, "rgba(37, 99, 235, 0)");
      ctx.fillStyle = glowLeft;
      ctx.fillRect(0, 0, W, H);

      const glowRight = ctx.createRadialGradient(1060, 120, 20, 1060, 120, 420);
      glowRight.addColorStop(0, "rgba(249, 115, 22, 0.30)");
      glowRight.addColorStop(1, "rgba(249, 115, 22, 0)");
      ctx.fillStyle = glowRight;
      ctx.fillRect(0, 0, W, H);

      // Outer golden accent border
      ctx.strokeStyle = "rgba(251, 191, 36, 0.35)";
      ctx.lineWidth = 4;
      drawRoundedRect(ctx, 14, 14, W - 28, H - 28, 22);
      ctx.stroke();

      // 2. Top Broadcast Header Bar
      drawRoundedRect(ctx, 32, 28, W - 64, 74, 16);
      ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Brand pill on left
      drawRoundedRect(ctx, 48, 42, 210, 46, 12);
      const brandGrad = ctx.createLinearGradient(48, 42, 258, 88);
      brandGrad.addColorStop(0, "#2563EB");
      brandGrad.addColorStop(1, "#1D4ED8");
      ctx.fillStyle = brandGrad;
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 22px 'Noto Sans Devanagari', 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("VOTE METER 2027", 153, 73);

      // Constituency Name in center-left of header
      ctx.textAlign = "left";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 28px 'Noto Sans Devanagari', 'Segoe UI', sans-serif";
      ctx.fillText(
        `#${constituency.number} ${constituency.nameHi} विधानसभा`,
        278,
        64
      );
      ctx.fillStyle = "#93C5FD";
      ctx.font = "700 16px 'Noto Sans Devanagari', 'Segoe UI', sans-serif";
      ctx.fillText(
        `जिला ${constituency.districtHi} (${constituency.district}) • हिमाचल प्रदेश लाइव ओपिनियन पोल`,
        278,
        88
      );

      // Live Badge + Total Votes on right
      drawRoundedRect(ctx, 945, 42, 205, 46, 12);
      ctx.fillStyle = "#DC2626";
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 18px 'Noto Sans Devanagari', 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`● LIVE • ${totalVotes.toLocaleString("en-IN")} वोट`, 1047, 72);

      // 3. Catchy Viral Banner ("मैंने वोट कर दिया — अब आपकी बारी!")
      drawRoundedRect(ctx, 32, 116, W - 64, 72, 16);
      const bannerGrad = ctx.createLinearGradient(32, 116, W - 32, 188);
      bannerGrad.addColorStop(0, "#F97316");
      bannerGrad.addColorStop(0.5, "#EA580C");
      bannerGrad.addColorStop(1, "#D97706");
      ctx.fillStyle = bannerGrad;
      ctx.fill();

      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 32px 'Noto Sans Devanagari', 'Segoe UI', sans-serif";
      ctx.fillText("मैंने वोट कर दिया — अब आपकी बारी!", W / 2, 152);
      ctx.fillStyle = "#FEF3C7";
      ctx.font = "700 16px 'Noto Sans Devanagari', 'Segoe UI', sans-serif";
      ctx.fillText(
        `जानिए ${constituency.nameHi} विधानसभा में अभी कौन चल रहा है आगे • नीचे दिए लिंक से अभी वोट दें`,
        W / 2,
        177
      );

      // 4. Candidate Live Status Cards (2x2 Grid for up to 4 candidates, or centered if fewer)
      const loadedPhotos = await Promise.all(
        topCandidates.map(async (c) => ({
          photo: c.photoUrl ? await loadImage(c.photoUrl) : null,
          symbol: c.partySymbolUrl ? await loadImage(c.partySymbolUrl) : null,
        }))
      );

      if (cancelled) return;

      const cardGapX = 24;
      const cardGapY = 18;
      const startX = 32;
      const startY = 204;
      const cardW = (W - 64 - cardGapX) / 2;
      const cardH = 160;

      topCandidates.forEach((c, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = startX + col * (cardW + cardGapX);
        const y = startY + row * (cardH + cardGapY);

        // Card container
        drawRoundedRect(ctx, x, y, cardW, cardH, 18);
        ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
        ctx.fill();

        // Left party accent bar
        drawRoundedRect(ctx, x, y, 10, cardH, 6);
        ctx.fillStyle = c.partyColor || "#2563EB";
        ctx.fill();

        // Circular Candidate Photo
        const photoCX = x + 68;
        const photoCY = y + 66;
        const photoR = 44;

        ctx.save();
        ctx.beginPath();
        ctx.arc(photoCX, photoCY, photoR, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        const loaded = loadedPhotos[idx];
        if (loaded?.photo) {
          const img = loaded.photo;
          const scale = Math.max((photoR * 2) / img.width, (photoR * 2) / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, photoCX - dw / 2, photoCY - dh / 2, dw, dh);
        } else {
          ctx.fillStyle = c.partyColor || "#1E293B";
          ctx.fillRect(photoCX - photoR, photoCY - photoR, photoR * 2, photoR * 2);
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "900 26px sans-serif";
          ctx.textAlign = "center";
          const initials =
            c.partyShortCode === "NOTA"
              ? "NOTA"
              : c.fullName
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();
          ctx.fillText(initials, photoCX, photoCY + 9);
        }
        ctx.restore();

        // Photo ring border
        ctx.beginPath();
        ctx.arc(photoCX, photoCY, photoR, 0, Math.PI * 2);
        ctx.strokeStyle = c.partyColor || "#0B1B3B";
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Party Logo badge overlapping bottom-right of photo
        if (loaded?.symbol) {
          const symCX = photoCX + 32;
          const symCY = photoCY + 30;
          ctx.save();
          ctx.beginPath();
          ctx.arc(symCX, symCY, 18, 0, Math.PI * 2);
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
          ctx.strokeStyle = "#CBD5E1";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.clip();
          ctx.drawImage(loaded.symbol, symCX - 15, symCY - 15, 30, 30);
          ctx.restore();
        }

        // Candidate Name & Party
        const textX = x + 130;
        const maxTextW = cardW - 255;
        ctx.textAlign = "left";
        ctx.fillStyle = "#0B1B3B";
        ctx.font = "900 24px 'Noto Sans Devanagari', 'Segoe UI', sans-serif";
        ctx.fillText(truncateText(ctx, c.fullNameHi || c.fullName, maxTextW), textX, y + 52);

        ctx.fillStyle = "#475569";
        ctx.font = "700 16px 'Noto Sans Devanagari', 'Segoe UI', sans-serif";
        ctx.fillText(
          truncateText(ctx, `${c.partyNameHi} (${c.partyShortCode})`, maxTextW),
          textX,
          y + 80
        );

        // Vote Count & Percentage on top-right of card
        ctx.textAlign = "right";
        ctx.fillStyle = c.partyColor || "#0B1B3B";
        ctx.font = "900 30px 'Segoe UI', sans-serif";
        ctx.fillText(`${c.percentage}%`, x + cardW - 20, y + 54);

        ctx.fillStyle = "#0F172A";
        ctx.font = "800 16px 'Noto Sans Devanagari', 'Segoe UI', sans-serif";
        ctx.fillText(`${c.votes.toLocaleString("en-IN")} वोट`, x + cardW - 20, y + 80);

        // Progress bar at bottom of card
        const barX = x + 24;
        const barY = y + 124;
        const barW = cardW - 44;
        const barH = 16;
        drawRoundedRect(ctx, barX, barY, barW, barH, 8);
        ctx.fillStyle = "#E2E8F0";
        ctx.fill();

        const fillW = Math.max(c.votes > 0 ? 18 : 0, (barW * Math.min(c.percentage, 100)) / 100);
        if (fillW > 0) {
          drawRoundedRect(ctx, barX, barY, fillW, barH, 8);
          ctx.fillStyle = c.partyColor || "#2563EB";
          ctx.fill();
        }
      });

      // 5. Footer Strip with Constituency URL
      drawRoundedRect(ctx, 32, H - 72, W - 64, 46, 12);
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#FDE68A";
      ctx.font = "800 17px 'Noto Sans Devanagari', 'Segoe UI', sans-serif";
      ctx.fillText("जनता का मूड, जनता की आवाज़! • 100% गुप्त मतदान", 50, H - 43);

      ctx.textAlign = "right";
      ctx.fillStyle = "#60A5FA";
      ctx.font = "800 18px 'Segoe UI', sans-serif";
      ctx.fillText(`hpvotemeter.in/constituency/${constituency.slug}`, W - 50, H - 43);

      if (!cancelled) {
        try {
          setPreviewUrl(canvas.toDataURL("image/png"));
        } catch {
          // ignore tainted canvas edge case
        }
      }
    }

    renderPoster();
    return () => {
      cancelled = true;
    };
  }, [constituency, topCandidates, totalVotes]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function getPosterFile(): Promise<File | null> {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (!blob) return resolve(null);
        resolve(
          new File([blob], `hpvotemeter-${constituency.slug}-live.png`, {
            type: "image/png",
          })
        );
      }, "image/png");
    });
  }

  function downloadPoster() {
    if (!previewUrl) return;
    const a = document.createElement("a");
    a.href = previewUrl;
    a.download = `hpvotemeter-${constituency.slug}-live.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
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

  function isMobileDevice(): boolean {
    if (typeof navigator === "undefined") return false;
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  }

  async function tryMobileNativeImageShare(): Promise<boolean> {
    if (!isMobileDevice()) return false;
    if (typeof navigator === "undefined" || !navigator.share) return false;
    const file = await getPosterFile();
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
    if (isMobileDevice()) {
      const shared = await tryMobileNativeImageShare();
      if (shared) return;
      window.open(
        `https://api.whatsapp.com/send?text=${encodeURIComponent(shareCaption)}`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }

    // Desktop / PC: Redirect directly to WhatsApp Web (live OG image preview appears automatically!)
    window.open(
      `https://web.whatsapp.com/send?text=${encodeURIComponent(shareCaption)}`,
      "_blank",
      "noopener,noreferrer"
    );
    showToast("WhatsApp Web खुल गया है — लिंक प्रीव्यू में लाइव वोट पोस्टर अपने आप दिख जाएगा!");
  }

  async function handleFacebookShare() {
    await copyCaptionToClipboard();
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}&quote=${encodeURIComponent(shareCaption)}`,
      "_blank",
      "noopener,noreferrer"
    );
    showToast("Facebook शेयर खुल गया है — लाइव पोस्टर प्रीव्यू अपने आप आ जाएगा!");
  }

  async function handleInstagramShare() {
    await copyCaptionToClipboard();
    if (isMobileDevice()) {
      const shared = await tryMobileNativeImageShare();
      if (shared) return;
    }
    downloadPoster();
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
    showToast("X (Twitter) शेयर खुल गया है — लाइव पोस्टर प्रीव्यू अपने आप आ जाएगा!");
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
      {/* Hidden HD 1200x630 Canvas */}
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold",
              isPostVote
                ? "bg-emerald-600 text-white"
                : "bg-orange-500 text-white"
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

      {/* Live Landscape Poster Preview */}
      <div className="mt-4 overflow-hidden rounded-2xl border-2 border-slate-200 bg-[#07122A] shadow-lg">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt={`${constituency.nameHi} Live Vote Status Poster`}
            className="h-auto w-full object-cover"
          />
        ) : (
          <div className="flex aspect-[1200/630] items-center justify-center text-xs font-bold text-slate-300">
            लाइव वोट स्टेटस पोस्टर तैयार हो रहा है...
          </div>
        )}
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
          onClick={() => {
            downloadPoster();
            copyCaptionToClipboard();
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
