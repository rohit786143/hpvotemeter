import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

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
          party: { select: { shortCode: true, name: true, colorHex: true } },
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

  const topCandidates = (c?.candidates ?? [])
    .filter((cand) => !cand.slug.startsWith("nota-") && cand.party?.shortCode !== "NOTA")
    .sort((a, b) => b._count.votes - a._count.votes || a.fullName.localeCompare(b.fullName))
    .slice(0, 4);

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #050B1C 0%, #0B1D42 52%, #132E6B 100%)",
          padding: "36px 48px",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Broadcast Bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                padding: "10px 18px",
                borderRadius: "12px",
                background: "#2563EB",
                fontSize: "20px",
                fontWeight: 900,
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
              background: "#DC2626",
              color: "#FFFFFF",
              padding: "10px 20px",
              borderRadius: "12px",
              fontSize: "18px",
              fontWeight: 900,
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
            marginTop: "14px",
          }}
        >
          <span style={{ fontSize: "30px", fontWeight: 900, color: "#FFFFFF" }}>
            Maine Vote Kar Diya — Ab Aapki Baari!
          </span>
          <span style={{ fontSize: "16px", fontWeight: 700, color: "#FEF3C7", marginTop: "4px" }}>
            Cast Your Vote Now • See Who Is Leading in {c?.name ?? "Your Constituency"}
          </span>
        </div>

        {/* Live Candidates Grid */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "16px",
            marginTop: "18px",
            flex: 1,
          }}
        >
          {topCandidates.map((cand) => {
            const votes = cand._count.votes;
            const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
            const color = cand.party?.colorHex || "#2563EB";
            const partyCode = cand.party?.shortCode || "IND";
            return (
              <div
                key={cand.id}
                style={{
                  width: "544px",
                  background: "rgba(255,255,255,0.96)",
                  borderRadius: "16px",
                  padding: "18px 22px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  borderLeft: `10px solid ${color}`,
                  color: "#0B1B3B",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: "22px", fontWeight: 900 }}>{cand.fullName}</span>
                    <span style={{ fontSize: "15px", fontWeight: 700, color: "#475569" }}>
                      {partyCode}
                    </span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                    <span style={{ fontSize: "26px", fontWeight: 900, color }}>{pct}%</span>
                    <span style={{ fontSize: "15px", fontWeight: 800, color: "#0F172A" }}>
                      {votes} Votes
                    </span>
                  </div>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: "12px",
                    background: "#E2E8F0",
                    borderRadius: "999px",
                    overflow: "hidden",
                    display: "flex",
                    marginTop: "10px",
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(pct, votes > 0 ? 4 : 0)}%`,
                      height: "100%",
                      background: color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.18)",
            paddingTop: "14px",
            marginTop: "14px",
          }}
        >
          <span style={{ fontSize: "16px", color: "#FDE68A", fontWeight: 700 }}>
            100% Secret & Independent Opinion Poll • One Device = One Vote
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
