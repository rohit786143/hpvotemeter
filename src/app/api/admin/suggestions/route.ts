import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import type { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi("suggestions:manage");
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const constituencyId = searchParams.get("constituencyId");
  const sort = searchParams.get("sort") || "count";

  let orderBy: Prisma.CandidateSuggestionOrderByWithRelationInput[] = [
    { uniqueRequestCount: "desc" },
    { latestSuggestedAt: "desc" },
  ];

  if (sort === "newest") {
    orderBy = [{ latestSuggestedAt: "desc" }];
  } else if (sort === "constituency") {
    orderBy = [{ constituency: { number: "asc" } }, { uniqueRequestCount: "desc" }];
  } else if (sort === "pending") {
    orderBy = [{ status: "asc" }, { uniqueRequestCount: "desc" }];
  }

  const suggestions = await prisma.candidateSuggestion.findMany({
    where: {
      ...(status && status !== "ALL" ? { status: status as never } : {}),
      ...(constituencyId ? { constituencyId } : {}),
    },
    orderBy,
    include: {
      constituency: { select: { id: true, number: true, name: true, nameHi: true, district: true, slug: true } },
      approvedCandidate: { select: { id: true, fullName: true, slug: true } },
      requests: {
        orderBy: { createdAt: "desc" },
        take: 25,
        select: {
          id: true,
          requesterName: true,
          partyName: true,
          reason: true,
          consentGiven: true,
          createdAt: true,
        },
      },
    },
  });

  return NextResponse.json({ suggestions });
}
