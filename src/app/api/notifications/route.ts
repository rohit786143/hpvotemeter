import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEVICE_COOKIE_NAME, hashDeviceId, isValidDeviceId } from "@/lib/device";

export async function GET(request: NextRequest) {
  const cookieDeviceId = request.cookies.get(DEVICE_COOKIE_NAME)?.value;
  if (!isValidDeviceId(cookieDeviceId)) {
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }

  const deviceIdHash = hashDeviceId(cookieDeviceId);
  const notifications = await prisma.deviceNotification.findMany({
    where: { deviceIdHash },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      type: true,
      title: true,
      message: true,
      linkUrl: true,
      isRead: true,
      createdAt: true,
    },
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(request: NextRequest) {
  const cookieDeviceId = request.cookies.get(DEVICE_COOKIE_NAME)?.value;
  if (!isValidDeviceId(cookieDeviceId)) {
    return NextResponse.json({ success: true });
  }

  const deviceIdHash = hashDeviceId(cookieDeviceId);
  const body = (await request.json().catch(() => ({}))) as { id?: string };

  await prisma.deviceNotification.updateMany({
    where: {
      deviceIdHash,
      ...(body.id ? { id: body.id } : { isRead: false }),
    },
    data: { isRead: true },
  });

  return NextResponse.json({ success: true });
}
