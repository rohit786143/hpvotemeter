import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  generateTotpSecret,
  logAdminActivity,
  requireAdminApi,
  verifyTotpCode,
} from "@/lib/auth";
import { getClientIp } from "@/lib/rate-limit";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const user = await prisma.adminUser.findUnique({
    where: { id: auth.session.userId },
    select: {
      id: true,
      email: true,
      name: true,
      twoFactorEnabled: true,
      lastLoginAt: true,
      role: { select: { code: true, name: true, permissions: true } },
    },
  });

  return NextResponse.json({ user });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => ({}))) as {
    action?: "setup_2fa" | "enable_2fa" | "disable_2fa";
    secret?: string;
    code?: string;
  };

  if (body.action === "setup_2fa") {
    const secret = generateTotpSecret();
    const otpauthUrl = `otpauth://totp/VoteMeter:${encodeURIComponent(auth.session.email)}?secret=${secret}&issuer=VoteMeter`;
    return NextResponse.json({ secret, otpauthUrl });
  }

  if (body.action === "enable_2fa" && body.secret && body.code) {
    if (!verifyTotpCode(body.secret, body.code)) {
      return NextResponse.json({ error: "Invalid 6-digit verification code." }, { status: 400 });
    }
    await prisma.adminUser.update({
      where: { id: auth.session.userId },
      data: { twoFactorEnabled: true, twoFactorSecret: body.secret },
    });
    await logAdminActivity({
      adminUserId: auth.session.userId,
      action: "ENABLE_2FA",
      entityType: "ADMIN_USER",
      entityId: auth.session.userId,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ success: true, twoFactorEnabled: true });
  }

  if (body.action === "disable_2fa") {
    await prisma.adminUser.update({
      where: { id: auth.session.userId },
      data: { twoFactorEnabled: false, twoFactorSecret: null },
    });
    await logAdminActivity({
      adminUserId: auth.session.userId,
      action: "DISABLE_2FA",
      entityType: "ADMIN_USER",
      entityId: auth.session.userId,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ success: true, twoFactorEnabled: false });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
