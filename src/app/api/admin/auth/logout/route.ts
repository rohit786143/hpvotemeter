import { NextRequest, NextResponse } from "next/server";
import { clearAdminSessionCookie, getAdminSession, logAdminActivity } from "@/lib/auth";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (session) {
    await logAdminActivity({
      adminUserId: session.userId,
      action: "ADMIN_LOGOUT",
      entityType: "ADMIN_AUTH",
      entityId: session.userId,
      ipAddress: getClientIp(request),
    });
  }
  const response = NextResponse.json({ success: true });
  clearAdminSessionCookie(response);
  return response;
}
