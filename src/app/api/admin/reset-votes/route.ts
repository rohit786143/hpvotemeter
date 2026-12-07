import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAdminActivity, requireAdminApi } from "@/lib/auth";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi("settings:manage");
  if (auth.error) return auth.error;

  if (auth.session.roleCode !== "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "Only Super Admin can reset all votes." },
      { status: 403 }
    );
  }

  const [votes, deviceRecords, statePollVotes, notifications] = await prisma.$transaction([
    prisma.vote.deleteMany({}),
    prisma.deviceVotingRecord.deleteMany({}),
    prisma.statePollVote.deleteMany({}),
    prisma.deviceNotification.deleteMany({ where: { type: "VOTE_CONFIRMED" } }),
  ]);

  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "RESET_ALL_VOTES",
    entityType: "SYSTEM",
    entityId: "ALL_POLLS",
    details: {
      deletedVotes: votes.count,
      deletedDeviceRecords: deviceRecords.count,
      deletedStatePollVotes: statePollVotes.count,
      deletedNotifications: notifications.count,
    },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({
    success: true,
    message: "सभी विधानसभा और राज्य स्तरीय पोल के वोट सफलतापूर्वक 0 (रीसेट) कर दिए गए हैं।",
    deleted: {
      votes: votes.count,
      deviceRecords: deviceRecords.count,
      statePollVotes: statePollVotes.count,
      notifications: notifications.count,
    },
  });
}
