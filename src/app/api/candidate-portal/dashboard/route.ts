import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidateApi } from "@/lib/candidate-auth";

const selfUpdateSchema = z.object({
  fullNameHi: z.string().trim().max(120).optional().nullable(),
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
});

export async function GET() {
  const auth = await requireCandidateApi();
  if (auth.error) return auth.error;

  const candidate = await prisma.candidate.findUnique({
    where: { id: auth.session.candidateId },
    include: {
      constituency: { select: { id: true, number: true, name: true, nameHi: true, district: true, slug: true } },
      party: { select: { name: true, nameHi: true, shortCode: true, colorHex: true } },
      questions: {
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        select: {
          id: true,
          askerName: true,
          questionText: true,
          answerText: true,
          status: true,
          createdAt: true,
          answeredAt: true,
        },
      },
    },
  });

  if (!candidate) {
    return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
  }

  const activePoll = await prisma.poll.findFirst({
    where: { constituencyId: candidate.constituencyId, isDemo: false },
    orderBy: { createdAt: "desc" },
  });

  const candidateVotes = activePoll
    ? await prisma.vote.count({
        where: { pollId: activePoll.id, candidateId: candidate.id, isDemo: false },
      })
    : 0;
  const totalPollVotes = activePoll
    ? await prisma.vote.count({ where: { pollId: activePoll.id, isDemo: false } })
    : 0;

  const voteShare =
    totalPollVotes > 0 ? Number(((candidateVotes / totalPollVotes) * 100).toFixed(1)) : 0;

  // Panchayat-wise vote breakdown for this Premium Candidate
  const panchayatVotesRaw = activePoll
    ? await prisma.vote.groupBy({
        by: ["panchayatId"],
        where: {
          pollId: activePoll.id,
          candidateId: candidate.id,
          isDemo: false,
          panchayatId: { not: null },
        },
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
      })
    : [];

  const allPanchayats = await prisma.panchayat.findMany({
    where: { constituencyId: candidate.constituencyId, isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, nameHi: true },
  });

  const pVoteMap = new Map<string, number>();
  for (const row of panchayatVotesRaw) {
    if (row.panchayatId) pVoteMap.set(row.panchayatId, row._count.id);
  }

  const panchayatBreakdown = allPanchayats
    .map((p) => {
      const votes = pVoteMap.get(p.id) ?? 0;
      const percentage =
        candidateVotes > 0 ? Number(((votes / candidateVotes) * 100).toFixed(1)) : 0;
      return {
        panchayatId: p.id,
        name: p.name,
        nameHi: p.nameHi,
        votes,
        percentage,
      };
    })
    .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name));

  return NextResponse.json({
    candidate: {
      id: candidate.id,
      slug: candidate.slug,
      fullName: candidate.fullName,
      fullNameHi: candidate.fullNameHi,
      loginEmail: candidate.loginEmail,
      constituency: candidate.constituency,
      party: candidate.party,
      customPartyName: candidate.customPartyName,
      photoUrl: candidate.photoUrl,
      thumbnailUrl: candidate.thumbnailUrl,
      shortBio: candidate.shortBio,
      detailedBio: candidate.detailedBio,
      education: candidate.education,
      profession: candidate.profession,
      previousPositions: candidate.previousPositions,
      facebookUrl: candidate.facebookUrl,
      instagramUrl: candidate.instagramUrl,
      twitterUrl: candidate.twitterUrl,
      isPremium: candidate.isPremium,
      isVerified: candidate.isVerified,
    },
    stats: {
      candidateVotes,
      totalPollVotes,
      voteShare,
      totalQuestions: candidate.questions.length,
      pendingQuestions: candidate.questions.filter((q) => q.status === "PENDING").length,
      answeredQuestions: candidate.questions.filter((q) => q.status === "ANSWERED").length,
    },
    questions: candidate.questions,
    panchayatBreakdown,
  });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireCandidateApi();
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = selfUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "अमान्य प्रोफाइल विवरण। कृपया सही URL या टेक्स्ट दर्ज करें।", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const updated = await prisma.candidate.update({
    where: { id: auth.session.candidateId },
    data: {
      ...(data.fullNameHi !== undefined ? { fullNameHi: data.fullNameHi || null } : {}),
      ...(data.photoUrl !== undefined ? { photoUrl: data.photoUrl || null } : {}),
      ...(data.thumbnailUrl !== undefined ? { thumbnailUrl: data.thumbnailUrl || null } : {}),
      ...(data.shortBio !== undefined ? { shortBio: data.shortBio || null } : {}),
      ...(data.detailedBio !== undefined ? { detailedBio: data.detailedBio || null } : {}),
      ...(data.education !== undefined ? { education: data.education || null } : {}),
      ...(data.profession !== undefined ? { profession: data.profession || null } : {}),
      ...(data.previousPositions !== undefined ? { previousPositions: data.previousPositions || null } : {}),
      ...(data.facebookUrl !== undefined ? { facebookUrl: data.facebookUrl || null } : {}),
      ...(data.instagramUrl !== undefined ? { instagramUrl: data.instagramUrl || null } : {}),
      ...(data.twitterUrl !== undefined ? { twitterUrl: data.twitterUrl || null } : {}),
    },
    select: { id: true, slug: true, fullName: true, fullNameHi: true, photoUrl: true },
  });

  return NextResponse.json({ success: true, candidate: updated });
}
