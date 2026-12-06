import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logAdminActivity, requireAdminApi } from "@/lib/auth";
import { getClientIp } from "@/lib/rate-limit";

const createPollSchema = z.object({
  constituencyId: z.string().min(1),
  title: z.string().trim().min(3).max(200),
  titleHi: z.string().trim().min(2).max(200),
  description: z.string().trim().max(1000).optional().nullable(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  status: z.enum(["DRAFT", "ACTIVE", "PAUSED", "CLOSED"]).default("ACTIVE"),
  isDemo: z.boolean().default(false),
  candidateIds: z.array(z.string()).optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const constituencyId = searchParams.get("constituencyId");
  const status = searchParams.get("status");

  const polls = await prisma.poll.findMany({
    where: {
      ...(constituencyId ? { constituencyId } : {}),
      ...(status && status !== "ALL" ? { status: status as never } : {}),
    },
    orderBy: [{ constituency: { number: "asc" } }, { createdAt: "desc" }],
    include: {
      constituency: { select: { id: true, number: true, name: true, nameHi: true, district: true, slug: true } },
      createdBy: { select: { name: true, email: true } },
      pollCandidates: { select: { candidateId: true } },
      _count: { select: { votes: true } },
    },
  });

  return NextResponse.json({ polls });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi("polls:manage");
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = createPollSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid poll configuration", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (new Date(data.endTime) <= new Date(data.startTime)) {
    return NextResponse.json({ error: "End time must be after start time." }, { status: 400 });
  }

  const poll = await prisma.poll.create({
    data: {
      constituencyId: data.constituencyId,
      title: data.title,
      titleHi: data.titleHi,
      description: data.description || null,
      startTime: new Date(data.startTime),
      endTime: new Date(data.endTime),
      status: data.status,
      isDemo: data.isDemo,
      createdById: auth.session.userId,
      votingRules: { oneDeviceOneVotePerPoll: true, registrationRequired: false },
      ...(data.candidateIds && data.candidateIds.length > 0
        ? {
            pollCandidates: {
              create: data.candidateIds.map((candidateId, idx) => ({
                candidateId,
                displayOrder: idx,
              })),
            },
          }
        : {}),
    },
    include: {
      constituency: { select: { number: true, name: true, nameHi: true } },
    },
  });

  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "CREATE_POLL",
    entityType: "POLL",
    entityId: poll.id,
    details: { title: poll.title, constituencyId: poll.constituencyId, status: poll.status, isDemo: poll.isDemo },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ poll }, { status: 201 });
}
