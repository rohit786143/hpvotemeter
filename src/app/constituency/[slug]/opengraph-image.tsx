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
      _count: {
        select: {
          votes: { where: { isDemo: false } },
          candidates: { where: { isPublished: true, isArchived: false } },
        },
      },
    },
  });

  const name = c ? `${c.name} (#${c.number})` : "Himachal Pradesh 2027";
  const district = c ? `District ${c.district}, Himachal Pradesh` : "All 68 Assembly Constituencies";
  const votes = c?._count.votes ?? 0;
  const candidates = c?._count.candidates ?? 0;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #07122A 0%, #0B1B3B 55%, #1D4ED8 100%)",
          padding: "56px 64px",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "14px",
                background: "#2563EB",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "22px",
                fontWeight: 900,
              }}
            >
              VM
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "28px", fontWeight: 900, letterSpacing: "1px" }}>
                VOTE METER
              </span>
              <span style={{ fontSize: "15px", color: "#93C5FD" }}>
                HIMACHAL PRADESH OPINION POLL 2027
              </span>
            </div>
          </div>
          <div
            style={{
              background: "rgba(249,115,22,0.2)",
              border: "1px solid rgba(249,115,22,0.5)",
              color: "#FDBA74",
              padding: "10px 20px",
              borderRadius: "999px",
              fontSize: "18px",
              fontWeight: 700,
            }}
          >
            Independent Public Opinion Poll
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ fontSize: "24px", color: "#60A5FA", fontWeight: 700 }}>{district}</div>
          <div style={{ fontSize: "64px", fontWeight: 900, lineHeight: 1.1 }}>{name}</div>
          <div style={{ fontSize: "26px", color: "#E2E8F0" }}>
            Assembly Constituency Public Opinion Poll 2027
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.18)",
            paddingTop: "24px",
          }}
        >
          <div style={{ display: "flex", gap: "40px" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "16px", color: "#94A3B8" }}>Listed Candidates</span>
              <span style={{ fontSize: "34px", fontWeight: 800 }}>{candidates}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "16px", color: "#94A3B8" }}>Valid Public Votes</span>
              <span style={{ fontSize: "34px", fontWeight: 800 }}>{votes}</span>
            </div>
          </div>
          <div style={{ fontSize: "18px", color: "#CBD5E1" }}>
            No Registration Required • One Device = One Vote
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
