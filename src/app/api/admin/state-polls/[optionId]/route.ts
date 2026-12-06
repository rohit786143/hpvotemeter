import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logAdminActivity, requireAdminApi } from "@/lib/auth";
import { getClientIp } from "@/lib/rate-limit";

const updateOptionSchema = z.object({
  label: z.string().trim().min(1).max(120).optional(),
  labelHi: z.string().trim().min(1).max(120).optional(),
  partyTag: z.string().trim().max(30).optional().nullable(),
  photoUrl: z.string().trim().max(500).optional().nullable(),
  colorHex: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  displayOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ optionId: string }> }
) {
  const auth = await requireAdminApi("polls:manage");
  if (auth.error) return auth.error;

  const { optionId } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateOptionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid option update" }, { status: 400 });
  }

  const option = await prisma.statePollOption.update({
    where: { id: optionId },
    data: parsed.data,
  });

  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "UPDATE_STATE_POLL_OPTION",
    entityType: "STATE_POLL_OPTION",
    entityId: optionId,
    details: parsed.data,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ option });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ optionId: string }> }
) {
  const auth = await requireAdminApi("polls:manage");
  if (auth.error) return auth.error;

  const { optionId } = await context.params;
  const votes = await prisma.statePollVote.count({ where: { optionId } });

  if (votes > 0) {
    await prisma.statePollOption.update({
      where: { id: optionId },
      data: { isActive: false },
    });
    return NextResponse.json({
      success: true,
      disabled: true,
      message: "Option has votes and was hidden instead of deleted.",
    });
  }

  await prisma.statePollOption.delete({ where: { id: optionId } });
  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "DELETE_STATE_POLL_OPTION",
    entityType: "STATE_POLL_OPTION",
    entityId: optionId,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, deleted: true });
}
