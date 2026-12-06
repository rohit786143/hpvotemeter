import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logAdminActivity, requireAdminApi } from "@/lib/auth";
import { getClientIp } from "@/lib/rate-limit";

const createOptionSchema = z.object({
  statePollId: z.string().min(1),
  label: z.string().trim().min(1).max(120),
  labelHi: z.string().trim().min(1).max(120),
  partyTag: z.string().trim().max(30).optional().nullable(),
  photoUrl: z.string().trim().max(500).optional().nullable(),
  colorHex: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).default("#2563EB"),
  displayOrder: z.number().int().default(0),
});

const updatePollSchema = z.object({
  statePollId: z.string().min(1),
  title: z.string().trim().min(3).max(200).optional(),
  titleHi: z.string().trim().min(2).max(200).optional(),
  descriptionHi: z.string().trim().max(400).optional().nullable(),
  status: z.enum(["DRAFT", "ACTIVE", "PAUSED", "CLOSED"]).optional(),
});

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const polls = await prisma.statePoll.findMany({
    orderBy: { displayOrder: "asc" },
    include: {
      options: {
        orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
        include: {
          _count: { select: { votes: true } },
        },
      },
      _count: { select: { votes: true } },
    },
  });

  return NextResponse.json({ polls });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi("polls:manage");
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = createOptionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid option data", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const option = await prisma.statePollOption.create({
    data: {
      statePollId: parsed.data.statePollId,
      label: parsed.data.label,
      labelHi: parsed.data.labelHi,
      partyTag: parsed.data.partyTag || null,
      photoUrl: parsed.data.photoUrl || null,
      colorHex: parsed.data.colorHex,
      displayOrder: parsed.data.displayOrder,
      isActive: true,
    },
  });

  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "ADD_STATE_POLL_OPTION",
    entityType: "STATE_POLL",
    entityId: option.id,
    details: { statePollId: option.statePollId, label: option.label, labelHi: option.labelHi },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ option }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminApi("polls:manage");
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = updatePollSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid poll update" }, { status: 400 });
  }

  const { statePollId, ...data } = parsed.data;
  const poll = await prisma.statePoll.update({
    where: { id: statePollId },
    data,
  });

  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "UPDATE_STATE_POLL",
    entityType: "STATE_POLL",
    entityId: statePollId,
    details: data,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ poll });
}
