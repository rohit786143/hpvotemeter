import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, logAdminActivity, requireAdminApi } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { getClientIp } from "@/lib/rate-limit";

const createCandidateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  fullNameHi: z.string().trim().max(120).optional().nullable(),
  constituencyId: z.string().min(1),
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
  isPremium: z.boolean().default(false),
  loginEmail: z.string().trim().max(160).optional().nullable().or(z.literal("")),
  loginPassword: z.string().min(6).max(120).optional().nullable().or(z.literal("")),
  status: z
    .enum(["PUBLICLY_SUGGESTED", "ADMIN_APPROVED", "VOTE_METER_LISTED", "OFFICIALLY_ANNOUNCED"])
    .default("VOTE_METER_LISTED"),
  isVerified: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const constituencyId = searchParams.get("constituencyId");
  const search = (searchParams.get("search") || "").trim();
  const includeArchived = searchParams.get("includeArchived") === "true";

  const candidates = await prisma.candidate.findMany({
    where: {
      NOT: { slug: { startsWith: "nota-" } },
      ...(constituencyId ? { constituencyId } : {}),
      ...(!includeArchived ? { isArchived: false } : {}),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: "insensitive" } },
              { fullNameHi: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ constituency: { number: "asc" } }, { createdAt: "desc" }],
    include: {
      constituency: { select: { id: true, number: true, name: true, nameHi: true, district: true, slug: true } },
      party: { select: { id: true, name: true, nameHi: true, shortCode: true, colorHex: true } },
      _count: { select: { votes: { where: { isDemo: false } } } },
    },
  });

  const parties = await prisma.politicalParty.findMany({
    where: { isActive: true, shortCode: { not: "NOTA" } },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ candidates, parties });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi("candidates:manage");
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = createCandidateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid candidate fields", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const constituency = await prisma.constituency.findUnique({
    where: { id: data.constituencyId },
    select: { id: true, slug: true },
  });
  if (!constituency) {
    return NextResponse.json({ error: "Invalid constituency" }, { status: 404 });
  }

  const baseSlug = slugify(`${data.fullName}-${constituency.slug}`) || `candidate-${Date.now()}`;
  let slug = baseSlug;
  let counter = 1;
  while (await prisma.candidate.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${baseSlug}-${counter++}`;
  }

  const candidate = await prisma.candidate.create({
    data: {
      slug,
      fullName: data.fullName,
      fullNameHi: data.fullNameHi || null,
      constituencyId: data.constituencyId,
      partyId: data.partyId || null,
      customPartyName: data.customPartyName || null,
      photoUrl: data.photoUrl || null,
      thumbnailUrl: data.thumbnailUrl || data.photoUrl || null,
      shortBio: data.shortBio || null,
      detailedBio: data.detailedBio || null,
      education: data.education || null,
      profession: data.profession || null,
      previousPositions: data.previousPositions || null,
      facebookUrl: data.facebookUrl || null,
      instagramUrl: data.instagramUrl || null,
      twitterUrl: data.twitterUrl || null,
      isPremium: data.isPremium,
      loginEmail: data.loginEmail ? data.loginEmail.toLowerCase() : null,
      passwordHash: data.loginPassword ? hashPassword(data.loginPassword) : null,
      status: data.status,
      isVerified: data.isVerified,
      isPublished: data.isPublished,
    },
    include: {
      constituency: { select: { id: true, number: true, name: true, nameHi: true, slug: true } },
      party: true,
    },
  });

  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "CREATE_CANDIDATE",
    entityType: "CANDIDATE",
    entityId: candidate.id,
    details: { fullName: candidate.fullName, constituencyId: candidate.constituencyId },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ candidate }, { status: 201 });
}
