import { ImageResponse } from "next/og";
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

let cachedFontBuffer: ArrayBuffer | null = null;

async function getHindiFont(): Promise<ArrayBuffer | null> {
  if (cachedFontBuffer) return cachedFontBuffer;
  try {
    const fontPath = path.join(process.cwd(), "public", "fonts", "NotoSansDevanagari-Bold.ttf");
    const buf = await readFile(fontPath);
    cachedFontBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    return cachedFontBuffer;
  } catch {
    return null;
  }
}

async function loadImageDataUri(urlPath?: string | null): Promise<string | null> {
  if (!urlPath) return null;
  try {
    // 1. Local file from public/
    let rel = urlPath;
    if (rel.startsWith("/api/uploads/")) {
      rel = `/uploads/${rel.slice("/api/uploads/".length)}`;
    }
    if (rel.startsWith("/uploads/") || rel.startsWith("/images/")) {
      const fullPath = path.join(process.cwd(), "public", rel.replace(/^\/+/, ""));
      const buf = await readFile(fullPath);
      const ext = path.extname(fullPath).toLowerCase();
      const mime =
        ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
      return `data:${mime};base64,${buf.toString("base64")}`;
    }

    // 2. Remote HTTPS portrait (e.g. Wikimedia MLA photo) with 2.2s timeout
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
        const ct = res.headers.get("content-type") || "image/jpeg";
        if (!ct.startsWith("image/")) return null;
        const arr = await res.arrayBuffer();
        if (arr.byteLength > 2_000_000) return null;
        return `data:${ct.split(";")[0]};base64,${Buffer.from(arr).toString("base64")}`;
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

export default async function ConstituencyOGImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [fontData, c] = await Promise.all([
    getHindiFont(),
    prisma.constituency.findUnique({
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
    }),
  ]);

  const titleHi = c ? `#${c.number} ${c.nameHi} विधानसभा` : "हिमाचल प्रदेश 2027";
  const subtitleHi = c
    ? `जिला ${c.districtHi} (${c.district}) • हिमाचल प्रदेश लाइव ओपिनियन पोल`
    : "सभी 68 विधानसभा क्षेत्र • लाइव ओपिनियन पोल";
  const totalVotes = c?._count.votes ?? 0;

  // Sort candidates by live votes (NOTA last), take up to 4
  const rawTop = (c?.candidates ?? [])
    .sort((a, b) => {
      const aNota = a.slug.startsWith("nota-") || a.party?.shortCode === "NOTA" ? 1 : 0;
      const bNota = b.slug.startsWith("nota-") || b.party?.shortCode === "NOTA" ? 1 : 0;
      if (aNota !== bNota) return aNota - bNota;
      return b._count.votes - a._count.votes || a.fullName.localeCompare(b.fullName);
    })
    .slice(0, 4);

  const topCandidates = await Promise.all(
    rawTop.map(async (cand) => {
      const isNota = cand.slug.startsWith("nota-") || cand.party?.shortCode === "NOTA";
      const votes = cand._count.votes;
      const pct = totalVotes > 0 ? Number(((votes / totalVotes) * 100).toFixed(1)) : 0;
      const photoData = await loadImageDataUri(cand.photoUrl);
      const logoData = await loadImageDataUri(
        getPartyLogoPath(cand.party?.shortCode, cand.party?.symbolUrl)
      );
      return {
        id: cand.id,
        isNota,
        fullName: cand.fullName,
        fullNameHi: cand.fullNameHi || cand.fullName,
        partyCode: cand.party?.shortCode || "IND",
        partyNameHi: isNota
          ? "नोटा (NOTA)"
          : cand.party?.nameHi || cand.customPartyName || "निर्दलीय",
        color: cand.party?.colorHex || "#2563EB",
        votes,
        pct,
        photoData,
        logoData,
      };
    })
  );

  const isTwoOrLess = topCandidates.length <= 2;
  const row1 = topCandidates.slice(0, 2);
  const row2 = topCandidates.slice(2, 4);

  const renderLargeCard = (cand: (typeof topCandidates)[number], idx: number) => {
    const initials = cand.isNota
      ? "NOTA"
      : cand.fullName
          .split(" ")
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
          .toUpperCase();

    return (
      <div
        key={cand.id}
        style={{
          flex: 1,
          height: "282px",
          backgroundColor: "#FFFFFF",
          borderRadius: "22px",
          padding: "24px 26px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          borderTop: `8px solid ${cand.color}`,
          boxShadow: "0 18px 38px rgba(0,0,0,0.35)",
          color: "#0B1B3B",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          {/* Portrait + Overlapping Party Logo */}
          <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "18px" }}>
            <div style={{ position: "relative", display: "flex" }}>
              {cand.photoData ? (
                <img
                  src={cand.photoData}
                  width={104}
                  height={104}
                  style={{
                    borderRadius: "999px",
                    objectFit: "cover",
                    border: `4px solid ${cand.color}`,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "104px",
                    height: "104px",
                    borderRadius: "999px",
                    backgroundColor: cand.color,
                    color: "#FFFFFF",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "34px",
                    fontWeight: 900,
                    border: "4px solid #E2E8F0",
                  }}
                >
                  {initials}
                </div>
              )}
              {cand.logoData ? (
                <img
                  src={cand.logoData}
                  width={38}
                  height={38}
                  style={{
                    position: "absolute",
                    right: "-4px",
                    bottom: "-4px",
                    borderRadius: "999px",
                    backgroundColor: "#FFFFFF",
                    border: "2px solid #CBD5E1",
                    objectFit: "contain",
                  }}
                />
              ) : null}
            </div>

            <div style={{ display: "flex", flexDirection: "column", maxWidth: "250px" }}>
              <span
                style={{
                  fontSize: "13px",
                  fontWeight: 800,
                  color: "#FFFFFF",
                  backgroundColor: cand.color,
                  padding: "3px 10px",
                  borderRadius: "999px",
                  alignSelf: "flex-start",
                  marginBottom: "6px",
                }}
              >
                #{idx + 1} • {cand.partyCode}
              </span>
              <span style={{ fontSize: "26px", fontWeight: 900, color: "#0B1B3B", lineHeight: 1.15 }}>
                {cand.fullNameHi}
              </span>
              <span style={{ fontSize: "15px", fontWeight: 700, color: "#475569", marginTop: "4px" }}>
                {cand.partyNameHi}
              </span>
            </div>
          </div>

          {/* Giant Vote Percentage & Count */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <span style={{ fontSize: "42px", fontWeight: 900, color: cand.color, lineHeight: 1 }}>
              {cand.pct}%
            </span>
            <span
              style={{
                fontSize: "18px",
                fontWeight: 800,
                color: "#0F172A",
                marginTop: "6px",
                backgroundColor: "#F1F5F9",
                padding: "4px 12px",
                borderRadius: "10px",
              }}
            >
              {cand.votes.toLocaleString("en-IN")} वोट
            </span>
          </div>
        </div>

        {/* Sleek Broadcast Progress Bar */}
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <div
            style={{
              width: "100%",
              height: "20px",
              backgroundColor: "#E2E8F0",
              borderRadius: "999px",
              overflow: "hidden",
              display: "flex",
            }}
          >
            <div
              style={{
                width: `${Math.max(cand.pct, cand.votes > 0 ? 5 : 0)}%`,
                height: "100%",
                backgroundColor: cand.color,
                borderRadius: "999px",
              }}
            />
          </div>
        </div>
      </div>
    );
  };

  const renderCompactCard = (cand: (typeof topCandidates)[number], idx: number) => {
    const initials = cand.isNota
      ? "NOTA"
      : cand.fullName
          .split(" ")
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
          .toUpperCase();

    return (
      <div
        key={cand.id}
        style={{
          flex: 1,
          height: "142px",
          backgroundColor: "#FFFFFF",
          borderRadius: "18px",
          padding: "14px 18px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          borderLeft: `10px solid ${cand.color}`,
          boxShadow: "0 12px 24px rgba(0,0,0,0.3)",
          color: "#0B1B3B",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "14px" }}>
            <div style={{ position: "relative", display: "flex" }}>
              {cand.photoData ? (
                <img
                  src={cand.photoData}
                  width={68}
                  height={68}
                  style={{
                    borderRadius: "999px",
                    objectFit: "cover",
                    border: `3px solid ${cand.color}`,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "68px",
                    height: "68px",
                    borderRadius: "999px",
                    backgroundColor: cand.color,
                    color: "#FFFFFF",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "22px",
                    fontWeight: 900,
                  }}
                >
                  {initials}
                </div>
              )}
              {cand.logoData ? (
                <img
                  src={cand.logoData}
                  width={26}
                  height={26}
                  style={{
                    position: "absolute",
                    right: "-3px",
                    bottom: "-3px",
                    borderRadius: "999px",
                    backgroundColor: "#FFFFFF",
                    border: "2px solid #CBD5E1",
                    objectFit: "contain",
                  }}
                />
              ) : null}
            </div>

            <div style={{ display: "flex", flexDirection: "column", maxWidth: "285px" }}>
              <span style={{ fontSize: "21px", fontWeight: 900, color: "#0B1B3B", lineHeight: 1.15 }}>
                #{idx + 1} {cand.fullNameHi}
              </span>
              <span style={{ fontSize: "14px", fontWeight: 700, color: "#475569", marginTop: "3px" }}>
                {cand.partyNameHi} ({cand.partyCode})
              </span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <span style={{ fontSize: "28px", fontWeight: 900, color: cand.color, lineHeight: 1 }}>
              {cand.pct}%
            </span>
            <span style={{ fontSize: "15px", fontWeight: 800, color: "#0F172A", marginTop: "4px" }}>
              {cand.votes.toLocaleString("en-IN")} वोट
            </span>
          </div>
        </div>

        <div
          style={{
            width: "100%",
            height: "12px",
            backgroundColor: "#E2E8F0",
            borderRadius: "999px",
            overflow: "hidden",
            display: "flex",
          }}
        >
          <div
            style={{
              width: `${Math.max(cand.pct, cand.votes > 0 ? 5 : 0)}%`,
              height: "100%",
              backgroundColor: cand.color,
              borderRadius: "999px",
            }}
          />
        </div>
      </div>
    );
  };

  return new ImageResponse(
    (
      <div
        style={{
          height: "630px",
          width: "1200px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #040918 0%, #0B1D44 50%, #153478 100%)",
          padding: "26px 36px",
          color: "#FFFFFF",
          fontFamily: fontData ? "NotoDevanagari, sans-serif" : "sans-serif",
          border: "6px solid rgba(251, 191, 36, 0.55)",
        }}
      >
        {/* Top Broadcast Header */}
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            backgroundColor: "rgba(255, 255, 255, 0.08)",
            border: "1px solid rgba(255, 255, 255, 0.16)",
            borderRadius: "16px",
            padding: "12px 20px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                padding: "9px 18px",
                borderRadius: "12px",
                background: "linear-gradient(90deg, #2563EB 0%, #1D4ED8 100%)",
                fontSize: "20px",
                fontWeight: 900,
                display: "flex",
                letterSpacing: "0.5px",
              }}
            >
              VOTE METER 2027
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "27px", fontWeight: 900, lineHeight: 1.15 }}>{titleHi}</span>
              <span style={{ fontSize: "15px", color: "#93C5FD", fontWeight: 700, marginTop: "2px" }}>
                {subtitleHi}
              </span>
            </div>
          </div>

          <div
            style={{
              backgroundColor: "#DC2626",
              color: "#FFFFFF",
              padding: "10px 20px",
              borderRadius: "12px",
              fontSize: "19px",
              fontWeight: 900,
              display: "flex",
              boxShadow: "0 0 20px rgba(220,38,38,0.6)",
            }}
          >
            ● LIVE • {totalVotes.toLocaleString("en-IN")} वोट
          </div>
        </div>

        {/* Catchy Viral Saffron-Gold Ribbon */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "linear-gradient(90deg, #F97316 0%, #EA580C 50%, #D97706 100%)",
            borderRadius: "16px",
            padding: "12px 24px",
            boxShadow: "0 10px 24px rgba(234, 88, 12, 0.4)",
          }}
        >
          <span style={{ fontSize: "32px", fontWeight: 900, color: "#FFFFFF", lineHeight: 1.15 }}>
            मैंने वोट कर दिया — अब आपकी बारी!
          </span>
          <span style={{ fontSize: "16px", fontWeight: 700, color: "#FEF3C7", marginTop: "3px" }}>
            जानिए {c?.nameHi ?? "आपकी"} विधानसभा में अभी कौन चल रहा है आगे • नीचे दिए लिंक से अभी अपनी राय दें!
          </span>
        </div>

        {/* Dynamic Auto-Fill Candidate Cards (Large for 1-2, 2x2 Grid for 3-4) */}
        {isTwoOrLess ? (
          <div style={{ display: "flex", flexDirection: "row", gap: "22px" }}>
            {row1.map((cand, idx) => renderLargeCard(cand, idx))}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", flexDirection: "row", gap: "18px" }}>
              {row1.map((cand, idx) => renderCompactCard(cand, idx))}
            </div>
            <div style={{ display: "flex", flexDirection: "row", gap: "18px" }}>
              {row2.map((cand, idx) => renderCompactCard(cand, idx + 2))}
            </div>
          </div>
        )}

        {/* Bottom Broadcast Footer Strip */}
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            backgroundColor: "rgba(4, 10, 24, 0.78)",
            border: "1px solid rgba(148, 163, 184, 0.25)",
            borderRadius: "12px",
            padding: "10px 20px",
          }}
        >
          <span style={{ fontSize: "16px", color: "#FDE68A", fontWeight: 800 }}>
            जनता का मूड, जनता की आवाज़! • 100% गुप्त मतदान
          </span>
          <span style={{ fontSize: "18px", color: "#60A5FA", fontWeight: 800 }}>
            hpvotemeter.in/constituency/{slug}
          </span>
        </div>
      </div>
    ),
    {
      ...size,
      ...(fontData
        ? {
            fonts: [
              {
                name: "NotoDevanagari",
                data: fontData,
                style: "normal",
                weight: 700,
              },
            ],
          }
        : {}),
    }
  );
}
