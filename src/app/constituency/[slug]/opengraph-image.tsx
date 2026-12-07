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

async function loadLocalDataUri(urlPath?: string | null): Promise<string | null> {
  if (!urlPath) return null;
  try {
    let rel = urlPath;
    if (rel.startsWith("/api/uploads/")) {
      rel = `/uploads/${rel.slice("/api/uploads/".length)}`;
    }
    if (!rel.startsWith("/uploads/") && !rel.startsWith("/images/")) {
      return null;
    }
    const fullPath = path.join(process.cwd(), "public", rel.replace(/^\/+/, ""));
    const buf = await readFile(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    const mime =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
          ? "image/webp"
          : "image/jpeg";
    return `data:${mime};base64,${buf.toString("base64")}`;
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

  const c = await prisma.constituency.findUnique({
    where: { slug },
    include: {
      candidates: {
        where: { isPublished: true, isArchived: false },
        include: {
          party: { select: { shortCode: true, name: true, colorHex: true, symbolUrl: true } },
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

  const name = c ? `#${c.number} ${c.name}` : "Himachal Pradesh 2027";
  const district = c ? `District ${c.district}, Himachal Pradesh` : "All 68 Assembly Constituencies";
  const totalVotes = c?._count.votes ?? 0;

  const rawTop = (c?.candidates ?? [])
    .filter((cand) => !cand.slug.startsWith("nota-") && cand.party?.shortCode !== "NOTA")
    .sort((a, b) => b._count.votes - a._count.votes || a.fullName.localeCompare(b.fullName))
    .slice(0, 4);

  const topCandidates = await Promise.all(
    rawTop.map(async (cand) => {
      const votes = cand._count.votes;
      const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
      const photoData = await loadLocalDataUri(cand.photoUrl);
      const logoData = await loadLocalDataUri(
        getPartyLogoPath(cand.party?.shortCode, cand.party?.symbolUrl)
      );
      return {
        id: cand.id,
        fullName: cand.fullName,
        partyCode: cand.party?.shortCode || "IND",
        partyName: cand.party?.name || cand.customPartyName || "Independent",
        color: cand.party?.colorHex || "#2563EB",
        votes,
        pct,
        photoData,
        logoData,
      };
    })
  );

  const row1 = topCandidates.slice(0, 2);
  const row2 = topCandidates.slice(2, 4);

  const renderCard = (cand: (typeof topCandidates)[number]) => {
    const initials = cand.fullName
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    return (
      <div
        key={cand.id}
        style={{
          width: "544px",
          height: "148px",
          backgroundColor: "#FFFFFF",
          borderRadius: "16px",
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          borderLeft: `10px solid ${cand.color}`,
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
                  fontSize: "24px",
                  fontWeight: 900,
                }}
              >
                {initials}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", maxWidth: "280px" }}>
              <span style={{ fontSize: "22px", fontWeight: 900, color: "#0B1B3B" }}>
                {cand.fullName}
              </span>
              <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "8px", marginTop: "4px" }}>
                {cand.logoData ? (
                  <img
                    src={cand.logoData}
                    width={22}
                    height={22}
                    style={{ borderRadius: "999px", objectFit: "contain" }}
                  />
                ) : null}
                <span style={{ fontSize: "15px", fontWeight: 700, color: "#475569" }}>
                  {cand.partyCode}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <span style={{ fontSize: "28px", fontWeight: 900, color: cand.color }}>
              {cand.pct}%
            </span>
            <span style={{ fontSize: "15px", fontWeight: 800, color: "#0F172A" }}>
              {cand.votes} Votes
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
          background: "linear-gradient(135deg, #050B1C 0%, #0B1D42 52%, #132E6B 100%)",
          padding: "32px 48px",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Broadcast Bar */}
        <div style={{ display: "flex", flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                padding: "10px 18px",
                borderRadius: "12px",
                backgroundColor: "#2563EB",
                fontSize: "20px",
                fontWeight: 900,
                display: "flex",
              }}
            >
              VOTE METER 2027
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "28px", fontWeight: 900 }}>{name} Assembly</span>
              <span style={{ fontSize: "16px", color: "#93C5FD", fontWeight: 700 }}>{district}</span>
            </div>
          </div>

          <div
            style={{
              backgroundColor: "#DC2626",
              color: "#FFFFFF",
              padding: "10px 20px",
              borderRadius: "12px",
              fontSize: "18px",
              fontWeight: 900,
              display: "flex",
            }}
          >
            LIVE • {totalVotes} VOTES
          </div>
        </div>

        {/* Catchy Viral Banner */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "linear-gradient(90deg, #F97316 0%, #EA580C 50%, #D97706 100%)",
            borderRadius: "16px",
            padding: "14px 24px",
          }}
        >
          <span style={{ fontSize: "30px", fontWeight: 900, color: "#FFFFFF" }}>
            Maine Vote Kar Diya — Ab Aapki Baari!
          </span>
          <span style={{ fontSize: "16px", fontWeight: 700, color: "#FEF3C7", marginTop: "4px" }}>
            Vote Now & See Live Leading Candidate in {c?.name ?? "Your Constituency"}
          </span>
        </div>

        {/* Live Candidates 2-Row Grid */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", flexDirection: "row", gap: "16px" }}>
            {row1.map(renderCard)}
          </div>
          {row2.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "row", gap: "16px" }}>
              {row2.map(renderCard)}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.2)",
            paddingTop: "12px",
          }}
        >
          <span style={{ fontSize: "16px", color: "#FDE68A", fontWeight: 700 }}>
            100% Secret & Independent Public Opinion Poll • One Device = One Vote
          </span>
          <span style={{ fontSize: "18px", color: "#60A5FA", fontWeight: 800 }}>
            hpvotemeter.in/constituency/{slug}
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
