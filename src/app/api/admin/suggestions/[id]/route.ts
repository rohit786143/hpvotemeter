import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logAdminActivity, requireAdminApi } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { getClientIp } from "@/lib/rate-limit";

const actionSchema = z.object({
  action: z.enum([
    "APPROVE",
    "REJECT",
    "REQUEST_VERIFICATION",
    "MERGE_DUPLICATE",
    "MARK_ALREADY_LISTED",
  ]),
  adminNotes: z.string().max(1000).optional(),
  targetSuggestionId: z.string().optional(),
  // Fields used during APPROVE
  constituencyId: z.string().optional(),
  fullName: z.string().trim().min(2).max(120).optional(),
  fullNameHi: z.string().trim().max(120).optional().nullable(),
  partyId: z.string().optional().nullable(),
  customPartyName: z.string().trim().max(120).optional().nullable(),
  photoUrl: z.string().trim().max(500).optional().nullable(),
  thumbnailUrl: z.string().trim().max(500).optional().nullable(),
  shortBio: z.string().trim().max(400).optional().nullable(),
  detailedBio: z.string().trim().max(4000).optional().nullable(),
  status: z
    .enum(["PUBLICLY_SUGGESTED", "ADMIN_APPROVED", "VOTE_METER_LISTED", "OFFICIALLY_ANNOUNCED"])
    .optional(),
  isPublished: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("suggestions:manage");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid suggestion action payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const suggestion = await prisma.candidateSuggestion.findUnique({
    where: { id },
    include: { constituency: true },
  });
  if (!suggestion) {
    return NextResponse.json({ error: "Suggestion not found" }, { status: 404 });
  }

  const data = parsed.data;
  const ip = getClientIp(request);

  if (data.action === "APPROVE") {
    const targetConstituencyId = data.constituencyId || suggestion.constituencyId;
    const constituency = await prisma.constituency.findUnique({
      where: { id: targetConstituencyId },
    });
    if (!constituency) {
      return NextResponse.json({ error: "Invalid constituency" }, { status: 400 });
    }

    const fullName = data.fullName || suggestion.displayName;
    const baseSlug = slugify(`${fullName}-${constituency.slug}`) || `candidate-${Date.now()}`;
    let slug = baseSlug;
    let counter = 1;
    while (await prisma.candidate.findUnique({ where: { slug }, select: { id: true } })) {
      slug = `${baseSlug}-${counter++}`;
    }

    const result = await prisma.$transaction(async (tx) => {
      const candidate = await tx.candidate.create({
        data: {
          slug,
          fullName,
          fullNameHi: data.fullNameHi || null,
          constituencyId: targetConstituencyId,
          partyId: data.partyId || null,
          customPartyName: data.customPartyName || suggestion.partyName || null,
          photoUrl: data.photoUrl || null,
          thumbnailUrl: data.thumbnailUrl || data.photoUrl || null,
          shortBio: data.shortBio || null,
          detailedBio: data.detailedBio || null,
          status: data.status || "ADMIN_APPROVED",
          isVerified: true,
          isPublished: data.isPublished ?? true,
        },
      });

      const updatedSuggestion = await tx.candidateSuggestion.update({
        where: { id },
        data: {
          status: "APPROVED",
          approvedCandidateId: candidate.id,
          adminNotes: data.adminNotes || null,
        },
      });

      return { candidate, suggestion: updatedSuggestion };
    });

    await logAdminActivity({
      adminUserId: auth.session.userId,
      action: "APPROVE_CANDIDATE_SUGGESTION",
      entityType: "CANDIDATE_SUGGESTION",
      entityId: id,
      details: { candidateId: result.candidate.id, fullName, constituencyId: targetConstituencyId },
      ipAddress: ip,
    });

    return NextResponse.json(result);
  }

  if (data.action === "MERGE_DUPLICATE") {
    if (!data.targetSuggestionId || data.targetSuggestionId === id) {
      return NextResponse.json({ error: "Valid targetSuggestionId required to merge." }, { status: 400 });
    }
    const target = await prisma.candidateSuggestion.findUnique({
      where: { id: data.targetSuggestionId },
    });
    if (!target) {
      return NextResponse.json({ error: "Target suggestion not found." }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      const sourceRequests = await tx.suggestionRequest.findMany({ where: { suggestionId: id } });
      let addedCount = 0;
      for (const req of sourceRequests) {
        const exists = await tx.suggestionRequest.findUnique({
          where: {
            suggestionId_requesterDeviceHash: {
              suggestionId: target.id,
              requesterDeviceHash: req.requesterDeviceHash,
            },
          },
        });
        if (!exists) {
          await tx.suggestionRequest.update({
            where: { id: req.id },
            data: { suggestionId: target.id },
          });
          addedCount += 1;
        }
      }

      await tx.candidateSuggestion.update({
        where: { id: target.id },
        data: { uniqueRequestCount: { increment: addedCount }, latestSuggestedAt: new Date() },
      });

      await tx.candidateSuggestion.update({
        where: { id },
        data: { status: "MERGED", mergedIntoId: target.id, adminNotes: data.adminNotes || null },
      });
    });

    await logAdminActivity({
      adminUserId: auth.session.userId,
      action: "MERGE_CANDIDATE_SUGGESTION",
      entityType: "CANDIDATE_SUGGESTION",
      entityId: id,
      details: { targetSuggestionId: target.id },
      ipAddress: ip,
    });

    return NextResponse.json({ success: true });
  }

  const statusMap = {
    REJECT: "REJECTED",
    REQUEST_VERIFICATION: "VERIFICATION_REQUESTED",
    MARK_ALREADY_LISTED: "ALREADY_LISTED",
  } as const;

  const newStatus = statusMap[data.action];
  const updated = await prisma.candidateSuggestion.update({
    where: { id },
    data: {
      status: newStatus,
      adminNotes: data.adminNotes ?? suggestion.adminNotes,
    },
  });

  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: `SUGGESTION_${data.action}`,
    entityType: "CANDIDATE_SUGGESTION",
    entityId: id,
    details: { status: newStatus, adminNotes: data.adminNotes },
    ipAddress: ip,
  });

  return NextResponse.json({ suggestion: updated });
}
