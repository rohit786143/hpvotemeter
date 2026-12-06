import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const [
    totalConstituencies,
    totalCandidates,
    totalValidVotes,
    totalSuggestionRequestsAgg,
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    activePolls,
    closedPolls,
    duplicateAttemptsAgg,
    recentLogs,
  ] = await Promise.all([
    prisma.constituency.count(),
    prisma.candidate.count({
      where: {
        isArchived: false,
        NOT: { slug: { startsWith: "nota-" } },
      },
    }),
    prisma.vote.count({ where: { isDemo: false } }),
    prisma.candidateSuggestion.aggregate({ _sum: { uniqueRequestCount: true } }),
    prisma.candidateSuggestion.count({ where: { status: { in: ["PENDING", "VERIFICATION_REQUESTED"] } } }),
    prisma.candidateSuggestion.count({ where: { status: "APPROVED" } }),
    prisma.candidateSuggestion.count({ where: { status: "REJECTED" } }),
    prisma.poll.count({ where: { status: "ACTIVE", isDemo: false } }),
    prisma.poll.count({ where: { status: "CLOSED", isDemo: false } }),
    prisma.deviceVotingRecord.aggregate({ _sum: { duplicateAttempts: true }, where: { isDemo: false } }),
    prisma.adminActivityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { adminUser: { select: { name: true, email: true } } },
    }),
  ]);

  return NextResponse.json({
    stats: {
      totalConstituencies,
      totalCandidates,
      totalValidVotes,
      totalCandidateSuggestions: totalSuggestionRequestsAgg._sum.uniqueRequestCount ?? 0,
      pendingRequests,
      approvedRequests,
      rejectedRequests,
      activePolls,
      closedPolls,
      totalDuplicateAttempts: duplicateAttemptsAgg._sum.duplicateAttempts ?? 0,
    },
    recentLogs,
  });
}
