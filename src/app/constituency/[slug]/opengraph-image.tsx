import { createCanvas, GlobalFonts, loadImage, type Image, type SKRSContext2D } from "@napi-rs/canvas";
import { readFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

let fontRegistered = false;

function ensureHindiFontRegistered() {
  if (fontRegistered) return;
  try {
    const fontPath = path.join(process.cwd(), "public", "fonts", "NotoSansDevanagari-Bold.ttf");
    GlobalFonts.registerFromPath(fontPath, "NotoDevanagari");
    fontRegistered = true;
  } catch (err) {
    console.error("Failed to register NotoSansDevanagari-Bold.ttf:", err);
  }
}

async function loadPosterImage(urlPath?: string | null): Promise<Image | null> {
  if (!urlPath) return null;
  try {
    let rel = urlPath;
    if (rel.startsWith("/api/uploads/")) {
      rel = `/uploads/${rel.slice("/api/uploads/".length)}`;
    }
    if (rel.startsWith("/uploads/") || rel.startsWith("/images/")) {
      const fullPath = path.join(process.cwd(), "public", rel.replace(/^\/+/, ""));
      const buf = await readFile(fullPath);
      return await loadImage(buf);
    }

    if (rel.startsWith("https://") || rel.startsWith("http://")) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2200);
      try {
        const res = await fetch(rel, {
          signal: controller.signal,
          headers: { "User-Agent": "VoteMeterHP/1.0" },
        });
        clearTimeout(timer);
        if (!res.ok) return null;
        const ct = res.headers.get("content-type") || "";
        if (!ct.startsWith("image/")) return null;
        const arr = await res.arrayBuffer();
        if (arr.byteLength > 2_000_000) return null;
        return await loadImage(Buffer.from(arr));
      } catch {
        clearTimeout(timer);
        return null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

function getPartyLogoPath(shortCode?: string | null, dbUrl?: string | null): string | null {
  const code = (shortCode || "").toUpperCase().trim();
  if (code === "BJP") return "/uploads/parties/bjp.jpg";
  if (code === "INC" || code === "CONGRESS") return "/uploads/parties/inc.png";
  if (code === "AAP") return "/uploads/parties/aap.jpg";
  return dbUrl ?? null;
}

function drawRoundedRect(
  ctx: SKRSContext2D,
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

function truncateText(ctx: SKRSContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) {
    t = t.slice(0, -1);
  }
  return `${t}…`;
}

export default async function ConstituencyOGImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  ensureHindiFontRegistered();
  const { slug } = await params;

  const c = await prisma.constituency.findUnique({
    where: { slug },
    include: {
      candidates: {
        where: { isPublished: true, isArchived: false },
        include: {
          party: {
            select: { shortCode: true, name: true, nameHi: true, colorHex: true, symbolUrl: true },
          },
          _count: { select: { votes: { where: { isDemo: false } } } },
        },
      },
      _count: {
        select: {
          votes: { where: { isDemo: false } },
        },
      },
    },
  });

  const titleHi = c ? `#${c.number} ${c.nameHi} विधानसभा` : "हिमाचल प्रदेश 2027";
  const subtitleHi = c
    ? `जिला ${c.districtHi} (${c.district}) • हिमाचल प्रदेश लाइव ओपिनियन पोल`
    : "सभी 68 विधानसभा क्षेत्र • लाइव ओपिनियन पोल";
  const totalVotes = c?._count.votes ?? 0;

  // Strictly rank by highest votes first (Top 4 candidates with the most votes)
  const rawTop = (c?.candidates ?? [])
    .sort((a, b) => {
      if (b._count.votes !== a._count.votes) {
        return b._count.votes - a._count.votes;
      }
      const aNota = a.slug.startsWith("nota-") || a.party?.shortCode === "NOTA" ? 1 : 0;
      const bNota = b.slug.startsWith("nota-") || b.party?.shortCode === "NOTA" ? 1 : 0;
      if (aNota !== bNota) return aNota - bNota;
      return a.fullName.localeCompare(b.fullName);
    })
    .slice(0, 4);

  const topCandidates = await Promise.all(
    rawTop.map(async (cand) => {
      const isNota = cand.slug.startsWith("nota-") || cand.party?.shortCode === "NOTA";
      const votes = cand._count.votes;
      const pct = totalVotes > 0 ? Number(((votes / totalVotes) * 100).toFixed(1)) : 0;
      const photoImg = await loadPosterImage(cand.photoUrl);
      const logoImg = await loadPosterImage(
        getPartyLogoPath(cand.party?.shortCode, cand.party?.symbolUrl)
      );
      return {
        id: cand.id,
        isNota,
        fullName: cand.fullName,
        fullNameHi: isNota ? "नोटा (उपरोक्त में से कोई नहीं)" : cand.fullNameHi || cand.fullName,
        partyCode: cand.party?.shortCode || "IND",
        partyNameHi: isNota
          ? "नोटा (NOTA)"
          : cand.party?.nameHi || cand.customPartyName || "निर्दलीय",
        color: cand.party?.colorHex || "#2563EB",
        votes,
        pct,
        photoImg,
        logoImg,
      };
    })
  );

  const W = 1200;
  const H = 630;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");

  const FONT = "NotoDevanagari, sans-serif";

  // 1. Rich Broadcast Navy-to-Indigo Studio Background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, "#040918");
  bgGrad.addColorStop(0.5, "#0B1D44");
  bgGrad.addColorStop(1, "#153478");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle broadcast studio glow accents
  const glowLeft = ctx.createRadialGradient(150, 90, 20, 150, 90, 440);
  glowLeft.addColorStop(0, "rgba(37, 99, 235, 0.34)");
  glowLeft.addColorStop(1, "rgba(37, 99, 235, 0)");
  ctx.fillStyle = glowLeft;
  ctx.fillRect(0, 0, W, H);

  const glowRight = ctx.createRadialGradient(1050, 110, 20, 1050, 110, 440);
  glowRight.addColorStop(0, "rgba(249, 115, 22, 0.30)");
  glowRight.addColorStop(1, "rgba(249, 115, 22, 0)");
  ctx.fillStyle = glowRight;
  ctx.fillRect(0, 0, W, H);

  // Outer golden border frame
  ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
  ctx.lineWidth = 6;
  drawRoundedRect(ctx, 12, 12, W - 24, H - 24, 22);
  ctx.stroke();

  // 2. Top Broadcast Header Bar
  drawRoundedRect(ctx, 32, 26, W - 64, 76, 16);
  ctx.fillStyle = "rgba(255, 255, 255, 0.09)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Brand badge on left
  drawRoundedRect(ctx, 48, 40, 212, 48, 12);
  const brandGrad = ctx.createLinearGradient(48, 40, 260, 88);
  brandGrad.addColorStop(0, "#2563EB");
  brandGrad.addColorStop(1, "#1D4ED8");
  ctx.fillStyle = brandGrad;
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 21px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("VOTE METER 2027", 154, 71);

  // Constituency Hindi Title + District Subtitle
  ctx.textAlign = "left";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 28px ${FONT}`;
  ctx.fillText(truncateText(ctx, titleHi, 630), 278, 63);

  ctx.fillStyle = "#93C5FD";
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText(truncateText(ctx, subtitleHi, 630), 278, 88);

  // Live red badge on right
  drawRoundedRect(ctx, 938, 40, 214, 48, 12);
  ctx.fillStyle = "#DC2626";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 19px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText(`● LIVE • ${totalVotes.toLocaleString("en-IN")} वोट`, 1045, 71);

  // 3. Catchy Viral Saffron-Gold Ribbon
  drawRoundedRect(ctx, 32, 114, W - 64, 74, 16);
  const ribbonGrad = ctx.createLinearGradient(32, 114, W - 32, 188);
  ribbonGrad.addColorStop(0, "#F97316");
  ribbonGrad.addColorStop(0.5, "#EA580C");
  ribbonGrad.addColorStop(1, "#D97706");
  ctx.fillStyle = ribbonGrad;
  ctx.fill();

  ctx.textAlign = "center";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 32px ${FONT}`;
  ctx.fillText("मैंने वोट कर दिया — अब आपकी बारी!", W / 2, 151);

  ctx.fillStyle = "#FEF3C7";
  ctx.font = `700 16px ${FONT}`;
  ctx.fillText(
    `जानिए ${c?.nameHi ?? "आपकी"} विधानसभा में अभी कौन चल रहा है आगे • नीचे दिए लिंक से अभी अपनी राय दें!`,
    W / 2,
    177
  );

  // 4. Candidate Cards (Large 2-Card Layout for <=2, or Crisp 2x2 Grid for 3-4)
  const isTwoOrLess = topCandidates.length <= 2;

  if (isTwoOrLess) {
    const gap = 24;
    const cardW = (W - 64 - gap) / 2;
    const cardH = 310;
    const startY = 206;

    topCandidates.forEach((cand, idx) => {
      const x = 32 + idx * (cardW + gap);
      const y = startY;

      // White Broadcast Card
      drawRoundedRect(ctx, x, y, cardW, cardH, 22);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();

      // Top colored accent strip
      drawRoundedRect(ctx, x, y, cardW, 12, 8);
      ctx.fillStyle = cand.color;
      ctx.fill();

      // Large Circular Portrait
      const cx = x + 80;
      const cy = y + 116;
      const r = 56;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      if (cand.photoImg) {
        const img = cand.photoImg;
        const scale = Math.max((r * 2) / img.width, (r * 2) / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
      } else {
        ctx.fillStyle = cand.color;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `700 32px ${FONT}`;
        ctx.textAlign = "center";
        const initials = cand.isNota
          ? "NOTA"
          : cand.fullName
              .split(" ")
              .map((w) => w[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
        ctx.fillText(initials, cx, cy + 12);
      }
      ctx.restore();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = cand.color;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Party Logo Badge
      if (cand.logoImg) {
        const lx = cx + 38;
        const ly = cy + 38;
        ctx.save();
        ctx.beginPath();
        ctx.arc(lx, ly, 21, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        ctx.strokeStyle = "#CBD5E1";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.clip();
        ctx.drawImage(cand.logoImg, lx - 17, ly - 17, 34, 34);
        ctx.restore();
      }

      // Rank + Party Pill
      const textX = x + 154;
      drawRoundedRect(ctx, textX, y + 54, 118, 28, 14);
      ctx.fillStyle = cand.color;
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `700 13px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(`#${idx + 1} • ${cand.partyCode}`, textX + 59, y + 73);

      // Candidate Hindi Name & Party Name
      ctx.textAlign = "left";
      ctx.fillStyle = "#0B1B3B";
      ctx.font = `700 25px ${FONT}`;
      ctx.fillText(truncateText(ctx, cand.fullNameHi, cardW - 290), textX, y + 114);

      ctx.fillStyle = "#475569";
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText(truncateText(ctx, cand.partyNameHi, cardW - 290), textX, y + 144);

      // Big Percentage & Vote Badge on Right
      ctx.textAlign = "right";
      ctx.fillStyle = cand.color;
      ctx.font = `700 42px ${FONT}`;
      ctx.fillText(`${cand.pct}%`, x + cardW - 24, y + 108);

      drawRoundedRect(ctx, x + cardW - 126, y + 124, 102, 34, 10);
      ctx.fillStyle = "#F1F5F9";
      ctx.fill();
      ctx.fillStyle = "#0F172A";
      ctx.font = `700 17px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(`${cand.votes.toLocaleString("en-IN")} वोट`, x + cardW - 75, y + 147);

      // Bottom Progress Bar
      const barX = x + 28;
      const barY = y + 244;
      const barW = cardW - 56;
      const barH = 22;
      drawRoundedRect(ctx, barX, barY, barW, barH, 11);
      ctx.fillStyle = "#E2E8F0";
      ctx.fill();

      const fillW = Math.max(cand.votes > 0 ? 22 : 0, (barW * Math.min(cand.pct, 100)) / 100);
      if (fillW > 0) {
        drawRoundedRect(ctx, barX, barY, fillW, barH, 11);
        ctx.fillStyle = cand.color;
        ctx.fill();
      }
    });
  } else {
    const gapX = 22;
    const gapY = 18;
    const cardW = (W - 64 - gapX) / 2;
    const cardH = 152;
    const startY = 204;

    topCandidates.forEach((cand, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 32 + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      drawRoundedRect(ctx, x, y, cardW, cardH, 18);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();

      drawRoundedRect(ctx, x, y, 10, cardH, 6);
      ctx.fillStyle = cand.color;
      ctx.fill();

      const cx = x + 64;
      const cy = y + 64;
      const r = 42;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      if (cand.photoImg) {
        const img = cand.photoImg;
        const scale = Math.max((r * 2) / img.width, (r * 2) / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
      } else {
        ctx.fillStyle = cand.color;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `700 24px ${FONT}`;
        ctx.textAlign = "center";
        const initials = cand.isNota
          ? "NOTA"
          : cand.fullName
              .split(" ")
              .map((w) => w[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
        ctx.fillText(initials, cx, cy + 9);
      }
      ctx.restore();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = cand.color;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      if (cand.logoImg) {
        const lx = cx + 28;
        const ly = cy + 28;
        ctx.save();
        ctx.beginPath();
        ctx.arc(lx, ly, 16, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        ctx.strokeStyle = "#CBD5E1";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.clip();
        ctx.drawImage(cand.logoImg, lx - 13, ly - 13, 26, 26);
        ctx.restore();
      }

      const textX = x + 124;
      const maxW = cardW - 250;
      ctx.textAlign = "left";
      ctx.fillStyle = "#0B1B3B";
      ctx.font = `700 22px ${FONT}`;
      ctx.fillText(truncateText(ctx, `#${idx + 1} ${cand.fullNameHi}`, maxW), textX, y + 52);

      ctx.fillStyle = "#475569";
      ctx.font = `700 15px ${FONT}`;
      ctx.fillText(
        truncateText(ctx, `${cand.partyNameHi} (${cand.partyCode})`, maxW),
        textX,
        y + 80
      );

      ctx.textAlign = "right";
      ctx.fillStyle = cand.color;
      ctx.font = `700 30px ${FONT}`;
      ctx.fillText(`${cand.pct}%`, x + cardW - 20, y + 54);

      ctx.fillStyle = "#0F172A";
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText(`${cand.votes.toLocaleString("en-IN")} वोट`, x + cardW - 20, y + 82);

      const barX = x + 22;
      const barY = y + 120;
      const barW = cardW - 42;
      const barH = 14;
      drawRoundedRect(ctx, barX, barY, barW, barH, 7);
      ctx.fillStyle = "#E2E8F0";
      ctx.fill();

      const fillW = Math.max(cand.votes > 0 ? 18 : 0, (barW * Math.min(cand.pct, 100)) / 100);
      if (fillW > 0) {
        drawRoundedRect(ctx, barX, barY, fillW, barH, 7);
        ctx.fillStyle = cand.color;
        ctx.fill();
      }
    });
  }

  // 5. Bottom Broadcast Footer Strip
  drawRoundedRect(ctx, 32, H - 72, W - 64, 46, 12);
  ctx.fillStyle = "rgba(4, 10, 24, 0.84)";
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#FDE68A";
  ctx.font = `700 17px ${FONT}`;
  ctx.fillText("जनता का मूड, जनता की आवाज़! • 100% गुप्त मतदान", 50, H - 43);

  ctx.textAlign = "right";
  ctx.fillStyle = "#60A5FA";
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText(`hpvotemeter.in/constituency/${slug}`, W - 50, H - 43);

  const pngBuffer = canvas.toBuffer("image/png");

  return new Response(new Uint8Array(pngBuffer), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
