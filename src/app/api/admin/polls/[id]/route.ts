import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logAdminActivity, requireAdminApi } from "@/lib/auth";
import { getClientIp } from "@/lib/rate-limit";

const updatePollSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  titleHi: z.string().trim().min(2).max(200).optional(),
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  status: z.enum(["DRAFT", "ACTIVE", "PAUSED", "CLOSED"]).optional(),
  candidateIds: z.array(z.string()).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("polls:manage");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updatePollSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid poll update payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { candidateIds, startTime, endTime, ...rest } = parsed.data;

  const updated = await prisma.$transaction(async (tx) => {
    if (candidateIds !== undefined) {
      await tx.pollCandidate.deleteMany({ where: { pollId: id } });
      if (candidateIds.length > 0) {
        await tx.pollCandidate.createMany({
          data: candidateIds.map((candidateId, idx) => ({
            pollId: id,
            candidateId,
            displayOrder: idx,
          })),
        });
      }
    }

    return tx.poll.update({
      where: { id },
      data: {
        ...rest,
        ...(startTime ? { startTime: new Date(startTime) } : {}),
        ...(endTime ? { endTime: new Date(endTime) } : {}),
      },
      include: {
        constituency: { select: { number: true, name: true, nameHi: true } },
      },
    });
  });

  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "UPDATE_POLL",
    entityType: "POLL",
    entityId: id,
    details: parsed.data,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ poll: updated });
}
