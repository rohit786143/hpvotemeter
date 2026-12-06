import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logAdminActivity, requireAdminApi } from "@/lib/auth";
import { getClientIp } from "@/lib/rate-limit";

const updateSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  nameHi: z.string().trim().min(1).max(120).optional(),
  district: z.string().trim().min(2).max(100).optional(),
  districtHi: z.string().trim().min(1).max(100).optional(),
  category: z.enum(["GEN", "SC", "ST"]).optional(),
  description: z.string().max(1000).optional().nullable(),
  descriptionHi: z.string().max(1000).optional().nullable(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const constituencies = await prisma.constituency.findMany({
    orderBy: { number: "asc" },
    include: {
      _count: {
        select: {
          candidates: {
            where: {
              isArchived: false,
              NOT: { slug: { startsWith: "nota-" } },
            },
          },
          votes: { where: { isDemo: false } },
          polls: { where: { isDemo: false } },
          candidateSuggestions: true,
        },
      },
    },
  });

  return NextResponse.json({ constituencies });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminApi("constituencies:manage");
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid constituency data", details: parsed.error.flatten() }, { status: 400 });
  }

  const { id, ...data } = parsed.data;
  const updated = await prisma.constituency.update({
    where: { id },
    data,
  });

  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "UPDATE_CONSTITUENCY",
    entityType: "CONSTITUENCY",
    entityId: id,
    details: data,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ constituency: updated });
}
