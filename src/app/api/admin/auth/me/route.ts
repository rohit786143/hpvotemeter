import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createAdminSessionToken,
  generateTotpSecret,
  hashPassword,
  logAdminActivity,
  requireAdminApi,
  setAdminSessionCookie,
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
    action?: "setup_2fa" | "enable_2fa" | "disable_2fa" | "change_password" | "change_credentials";
    secret?: string;
    code?: string;
    currentPassword?: string;
    newPassword?: string;
    newEmail?: string;
  };

  if (body.action === "change_password" || body.action === "change_credentials") {
    const currentPassword = (body.currentPassword || "").trim();
    const newPassword = (body.newPassword || "").trim();
    const newEmail = (body.newEmail || "").trim().toLowerCase();

    if (!currentPassword) {
      return NextResponse.json(
        { error: "सुरक्षा के लिए वर्तमान पासवर्ड (Current Password) डालना अनिवार्य है।" },
        { status: 400 }
      );
    }
    if (!newEmail && !newPassword) {
      return NextResponse.json(
        { error: "कृपया नया ईमेल या नया पासवर्ड डालें।" },
        { status: 400 }
      );
    }
    if (newEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      return NextResponse.json(
        { error: "कृपया मान्य ईमेल पता (Valid Email) डालें।" },
        { status: 400 }
      );
    }
    if (newPassword && newPassword.length < 8) {
      return NextResponse.json(
        { error: "नया पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।" },
        { status: 400 }
      );
    }

    const dbUser = await prisma.adminUser.findUnique({
      where: { id: auth.session.userId },
      include: { role: true },
    });
    if (!dbUser || !verifyPassword(currentPassword, dbUser.passwordHash)) {
      return NextResponse.json(
        { error: "वर्तमान पासवर्ड (Current Password) गलत है।" },
        { status: 400 }
      );
    }

    if (newEmail && newEmail !== dbUser.email) {
      const exists = await prisma.adminUser.findUnique({ where: { email: newEmail } });
      if (exists && exists.id !== dbUser.id) {
        return NextResponse.json(
          { error: "यह ईमेल पहले से किसी अन्य एडमिन अकाउंट में उपयोग हो रहा है।" },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.adminUser.update({
      where: { id: dbUser.id },
      data: {
        ...(newEmail ? { email: newEmail } : {}),
        ...(newPassword ? { passwordHash: hashPassword(newPassword) } : {}),
      },
      include: { role: true },
    });

    await logAdminActivity({
      adminUserId: auth.session.userId,
      action: "UPDATE_ADMIN_CREDENTIALS",
      entityType: "ADMIN_USER",
      entityId: dbUser.id,
      details: { emailChanged: Boolean(newEmail && newEmail !== dbUser.email), passwordChanged: Boolean(newPassword) },
      ipAddress: getClientIp(request),
    });

    const permissions = Array.isArray(updated.role.permissions)
      ? (updated.role.permissions as string[])
      : [];
    const refreshedToken = await createAdminSessionToken({
      userId: updated.id,
      email: updated.email,
      name: updated.name,
      roleCode: updated.role.code,
      roleName: updated.role.name,
      permissions,
    });

    const response = NextResponse.json({
      success: true,
      email: updated.email,
      message: "एडमिन लॉगिन विवरण (ईमेल / पासवर्ड) सफलतापूर्वक अपडेट हो गया है!",
    });
    setAdminSessionCookie(response, refreshedToken);
    return response;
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
