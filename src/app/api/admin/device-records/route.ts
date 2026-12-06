import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAdminActivity, requireAdminApi } from "@/lib/auth";
import { getClientIp } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi("device_records:view");
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const constituencyId = searchParams.get("constituencyId") || undefined;
  const candidateId = searchParams.get("candidateId") || undefined;
  const pollId = searchParams.get("pollId") || undefined;
  const status = searchParams.get("status") || undefined;
  const deviceSearch = (searchParams.get("device") || "").trim();
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(100, Math.max(10, Number(searchParams.get("pageSize") || 25)));

  const where = {
    isDemo: false,
    ...(constituencyId ? { constituencyId } : {}),
    ...(candidateId ? { candidateId } : {}),
    ...(pollId ? { pollId } : {}),
    ...(status && status !== "ALL" ? { status: status as never } : {}),
    ...(deviceSearch
      ? {
          OR: [
            { maskedDeviceId: { contains: deviceSearch, mode: "insensitive" as const } },
            { deviceIdHash: { contains: deviceSearch, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(dateFrom || dateTo
      ? {
          votedAt: {
            ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
            ...(dateTo ? { lte: new Date(dateTo) } : {}),
          },
        }
      : {}),
  };

  const [records, total] = await Promise.all([
    prisma.deviceVotingRecord.findMany({
      where,
      orderBy: { votedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        maskedDeviceId: true,
        deviceIdHash: true,
        status: true,
        duplicateAttempts: true,
        votedAt: true,
        lastAttemptAt: true,
        constituency: { select: { id: true, number: true, name: true, nameHi: true, district: true } },
        poll: { select: { id: true, title: true, status: true } },
        candidate: { select: { id: true, fullName: true } },
      },
    }),
    prisma.deviceVotingRecord.count({ where }),
  ]);

  // Audit log every authorized admin access to device voting records
  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "VIEW_DEVICE_VOTING_RECORDS",
    entityType: "DEVICE_VOTING_RECORD",
    details: {
      filters: { constituencyId, candidateId, pollId, status, deviceSearch: deviceSearch ? "[FILTERED]" : null },
      resultCount: records.length,
      page,
    },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({
    records: records.map((r) => ({
      ...r,
      // Expose short hash prefix for cross-constituency reference search without leaking raw device ID
      deviceRefPrefix: r.deviceIdHash.slice(0, 12),
    })),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  });
}
