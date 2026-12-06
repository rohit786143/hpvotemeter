import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi("analytics:view");
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const district = searchParams.get("district") || undefined;
  const constituencyId = searchParams.get("constituencyId") || undefined;
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");

  const voteWhere = {
    isDemo: false,
    ...(constituencyId ? { constituencyId } : {}),
    ...(district && district !== "ALL" ? { constituency: { district } } : {}),
    ...(dateFrom || dateTo
      ? {
          createdAt: {
            ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
            ...(dateTo ? { lte: new Date(dateTo) } : {}),
          },
        }
      : {}),
  };

  const [
    validVotesCount,
    demoVotesCount,
    duplicateAgg,
    suspiciousCount,
    constituencies,
    recentVotes,
    topCandidates,
    suggestionsByStatus,
    topSuggestions,
  ] = await Promise.all([
    prisma.vote.count({ where: voteWhere }),
    prisma.vote.count({ where: { isDemo: true } }),
    prisma.deviceVotingRecord.aggregate({
      where: { isDemo: false },
      _sum: { duplicateAttempts: true },
    }),
    prisma.deviceVotingRecord.count({ where: { status: "SUSPICIOUS", isDemo: false } }),
    prisma.constituency.findMany({
      where: {
        ...(district && district !== "ALL" ? { district } : {}),
        ...(constituencyId ? { id: constituencyId } : {}),
      },
      orderBy: { number: "asc" },
      select: {
        id: true,
        number: true,
        name: true,
        nameHi: true,
        district: true,
        _count: {
          select: {
            votes: { where: { isDemo: false } },
            candidates: { where: { isPublished: true, isArchived: false } },
            candidateSuggestions: true,
          },
        },
      },
    }),
    prisma.vote.findMany({
      where: voteWhere,
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
      take: 5000,
    }),
    prisma.vote.groupBy({
      by: ["candidateId"],
      where: voteWhere,
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 12,
    }),
    prisma.candidateSuggestion.groupBy({
      by: ["status"],
      _count: { id: true },
      _sum: { uniqueRequestCount: true },
    }),
    prisma.candidateSuggestion.findMany({
      orderBy: { uniqueRequestCount: "desc" },
      take: 10,
      select: {
        id: true,
        displayName: true,
        partyName: true,
        uniqueRequestCount: true,
        status: true,
        constituency: { select: { name: true, nameHi: true, district: true } },
      },
    }),
  ]);

  // District-wise aggregation
  const districtMap = new Map<string, { district: string; constituencies: number; votes: number }>();
  for (const c of constituencies) {
    const entry = districtMap.get(c.district) ?? { district: c.district, constituencies: 0, votes: 0 };
    entry.constituencies += 1;
    entry.votes += c._count.votes;
    districtMap.set(c.district, entry);
  }

  // Daily voting activity (IST date buckets)
  const dailyMap = new Map<string, number>();
  for (const v of recentVotes) {
    const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(v.createdAt);
    dailyMap.set(dayKey, (dailyMap.get(dayKey) ?? 0) + 1);
  }

  // Hydrate top candidates
  const candidateIds = topCandidates.map((t) => t.candidateId);
  const candidateDetails = candidateIds.length
    ? await prisma.candidate.findMany({
        where: { id: { in: candidateIds } },
        select: {
          id: true,
          fullName: true,
          constituency: { select: { name: true, number: true } },
          party: { select: { shortCode: true, colorHex: true } },
        },
      })
    : [];
  const candMap = new Map(candidateDetails.map((c) => [c.id, c]));

  return NextResponse.json({
    summary: {
      validPublicVotes: validVotesCount,
      rejectedDuplicateAttempts: duplicateAgg._sum.duplicateAttempts ?? 0,
      suspiciousSubmissions: suspiciousCount,
      demoRecordsSeparate: demoVotesCount,
    },
    districtParticipation: Array.from(districtMap.values()).sort((a, b) => b.votes - a.votes),
    constituencyParticipation: constituencies
      .map((c) => ({
        id: c.id,
        number: c.number,
        name: c.name,
        nameHi: c.nameHi,
        district: c.district,
        votes: c._count.votes,
        candidates: c._count.candidates,
        suggestions: c._count.candidateSuggestions,
      }))
      .sort((a, b) => b.votes - a.votes || a.number - b.number),
    dailyActivity: Array.from(dailyMap.entries()).map(([date, votes]) => ({ date, votes })),
    candidateDistribution: topCandidates.map((t) => {
      const info = candMap.get(t.candidateId);
      return {
        candidateId: t.candidateId,
        fullName: info?.fullName ?? "Unknown",
        constituency: info?.constituency.name ?? "",
        party: info?.party?.shortCode ?? "IND",
        color: info?.party?.colorHex ?? "#2563EB",
        votes: t._count.id,
      };
    }),
    suggestionsByStatus,
    topSuggestions,
  });
}
