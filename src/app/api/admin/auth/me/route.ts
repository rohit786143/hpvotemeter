import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  generateTotpSecret,
  hashPassword,
  logAdminActivity,
  requireAdminApi,
  verifyPassword,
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
    action?: "setup_2fa" | "enable_2fa" | "disable_2fa" | "change_password";
    secret?: string;
    code?: string;
    currentPassword?: string;
    newPassword?: string;
  };

  if (body.action === "change_password") {
    const currentPassword = (body.currentPassword || "").trim();
    const newPassword = (body.newPassword || "").trim();
    if (!currentPassword || newPassword.length < 8) {
      return NextResponse.json(
        { error: "नया पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।" },
        { status: 400 }
      );
    }
    const dbUser = await prisma.adminUser.findUnique({
      where: { id: auth.session.userId },
      select: { id: true, passwordHash: true },
    });
    if (!dbUser || !verifyPassword(currentPassword, dbUser.passwordHash)) {
      return NextResponse.json(
        { error: "वर्तमान पासवर्ड (Current Password) गलत है।" },
        { status: 400 }
      );
    }
    await prisma.adminUser.update({
      where: { id: dbUser.id },
      data: { passwordHash: hashPassword(newPassword) },
    });
    await logAdminActivity({
      adminUserId: auth.session.userId,
      action: "CHANGE_PASSWORD",
      entityType: "ADMIN_USER",
      entityId: dbUser.id,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({
      success: true,
      message: "एडमिन पासवर्ड सफलतापूर्वक बदल दिया गया है!",
    });
  }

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
