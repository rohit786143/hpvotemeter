import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logAdminActivity, requireAdminApi } from "@/lib/auth";
import { getClientIp } from "@/lib/rate-limit";

const settingsSchema = z.object({
  website: z
    .object({
      siteName: z.string().trim().min(2).max(100).optional(),
      tagline: z.string().trim().min(2).max(200).optional(),
      contactEmail: z.string().trim().email().optional(),
      contactPhone: z.string().trim().max(40).optional().nullable(),
      contactAddress: z.string().trim().max(300).optional(),
      disclaimerHi: z.string().trim().max(1500).optional(),
      disclaimerEn: z.string().trim().max(1500).optional(),
      announcementBanner: z.string().trim().max(300).optional().nullable(),
      maintenanceMode: z.boolean().optional(),
    })
    .optional(),
  poll: z
    .object({
      defaultPollDurationDays: z.number().int().min(1).max(730).optional(),
      maxVotesPerIpPerHour: z.number().int().min(5).max(5000).optional(),
      maxSuggestionsPerDay: z.number().int().min(1).max(200).optional(),
      enableCaptcha: z.boolean().optional(),
      requireConsent: z.boolean().optional(),
    })
    .optional(),
});

export async function GET() {
  const auth = await requireAdminApi("settings:manage");
  if (auth.error) return auth.error;

  const [website, poll] = await Promise.all([
    prisma.websiteSettings.findUnique({ where: { id: "default" } }),
    prisma.pollSettings.findUnique({ where: { id: "default" } }),
  ]);

  return NextResponse.json({ website, poll });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminApi("settings:manage");
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings payload", details: parsed.error.flatten() }, { status: 400 });
  }

  const [website, poll] = await Promise.all([
    parsed.data.website
      ? prisma.websiteSettings.upsert({
          where: { id: "default" },
          update: parsed.data.website,
          create: { id: "default", ...parsed.data.website },
        })
      : prisma.websiteSettings.findUnique({ where: { id: "default" } }),
    parsed.data.poll
      ? prisma.pollSettings.upsert({
          where: { id: "default" },
          update: parsed.data.poll,
          create: { id: "default", ...parsed.data.poll },
        })
      : prisma.pollSettings.findUnique({ where: { id: "default" } }),
  ]);

  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "UPDATE_SETTINGS",
    entityType: "SETTINGS",
    details: parsed.data,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ website, poll });
}
