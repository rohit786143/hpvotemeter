import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, logAdminActivity, requireAdminApi } from "@/lib/auth";
import { getClientIp } from "@/lib/rate-limit";

const updateCandidateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  fullNameHi: z.string().trim().max(120).optional().nullable(),
  constituencyId: z.string().min(1).optional(),
  partyId: z.string().optional().nullable(),
  customPartyName: z.string().trim().max(120).optional().nullable(),
  photoUrl: z.string().trim().max(500).optional().nullable(),
  thumbnailUrl: z.string().trim().max(500).optional().nullable(),
  shortBio: z.string().trim().max(400).optional().nullable(),
  detailedBio: z.string().trim().max(4000).optional().nullable(),
  education: z.string().trim().max(300).optional().nullable(),
  profession: z.string().trim().max(300).optional().nullable(),
  previousPositions: z.string().trim().max(1000).optional().nullable(),
  facebookUrl: z.string().trim().url().max(400).optional().nullable().or(z.literal("")),
  instagramUrl: z.string().trim().url().max(400).optional().nullable().or(z.literal("")),
  twitterUrl: z.string().trim().url().max(400).optional().nullable().or(z.literal("")),
  isPremium: z.boolean().optional(),
  loginEmail: z.string().trim().max(160).optional().nullable().or(z.literal("")),
  loginPassword: z.string().min(6).max(120).optional().nullable().or(z.literal("")),
  status: z
    .enum(["PUBLICLY_SUGGESTED", "ADMIN_APPROVED", "VOTE_METER_LISTED", "OFFICIALLY_ANNOUNCED"])
    .optional(),
  isVerified: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  isArchived: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("candidates:manage");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateCandidateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const existing = await prisma.candidate.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
  }

  const { loginPassword, ...rest } = parsed.data;
  const updateData = {
    ...rest,
    ...(rest.facebookUrl !== undefined ? { facebookUrl: rest.facebookUrl || null } : {}),
    ...(rest.instagramUrl !== undefined ? { instagramUrl: rest.instagramUrl || null } : {}),
    ...(rest.twitterUrl !== undefined ? { twitterUrl: rest.twitterUrl || null } : {}),
    ...(rest.loginEmail !== undefined ? { loginEmail: rest.loginEmail ? rest.loginEmail.toLowerCase() : null } : {}),
    ...(loginPassword ? { passwordHash: hashPassword(loginPassword) } : {}),
  };

  const updated = await prisma.candidate.update({
    where: { id },
    data: updateData,
    include: {
      constituency: { select: { id: true, number: true, name: true, nameHi: true, slug: true } },
      party: true,
    },
  });

  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "UPDATE_CANDIDATE",
    entityType: "CANDIDATE",
    entityId: id,
    details: parsed.data,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ candidate: updated });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("candidates:manage");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const voteCount = await prisma.vote.count({ where: { candidateId: id, isDemo: false } });
  if (voteCount > 0) {
    // Archive instead of hard deleting candidates with valid votes to preserve poll integrity
    await prisma.candidate.update({
      where: { id },
      data: { isArchived: true, isPublished: false },
    });
    await logAdminActivity({
      adminUserId: auth.session.userId,
      action: "ARCHIVE_CANDIDATE_WITH_VOTES",
      entityType: "CANDIDATE",
      entityId: id,
      details: { voteCount },
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({
      success: true,
      archived: true,
      message: "Candidate has recorded votes and was archived instead of permanently deleted.",
    });
  }

  await prisma.candidate.delete({ where: { id } });
  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "DELETE_CANDIDATE",
    entityType: "CANDIDATE",
    entityId: id,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, deleted: true });
}
