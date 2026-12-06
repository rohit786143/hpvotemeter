import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createAdminSessionToken,
  logAdminActivity,
  setAdminSessionCookie,
  verifyPassword,
  verifyTotpCode,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
  totpCode: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`admin-login:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again in 15 minutes." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid email and password." }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.adminUser.findUnique({
      where: { email },
      include: { role: true },
    });

    if (!user || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
      await logAdminActivity({
        adminUserId: user?.id ?? null,
        action: "ADMIN_LOGIN_FAILED",
        entityType: "ADMIN_AUTH",
        details: { email },
        ipAddress: ip,
      });
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (user.twoFactorEnabled && user.twoFactorSecret) {
      if (!parsed.data.totpCode) {
        return NextResponse.json(
          { requiresTwoFactor: true, error: "Two-factor authentication code required." },
          { status: 403 }
        );
      }
      if (!verifyTotpCode(user.twoFactorSecret, parsed.data.totpCode)) {
        return NextResponse.json({ error: "Invalid 2FA verification code." }, { status: 401 });
      }
    }

    const permissions = Array.isArray(user.role.permissions)
      ? (user.role.permissions as string[])
      : [];

    const token = await createAdminSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      roleCode: user.role.code,
      roleName: user.role.name,
      permissions,
    });

    await prisma.adminUser.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await logAdminActivity({
      adminUserId: user.id,
      action: "ADMIN_LOGIN_SUCCESS",
      entityType: "ADMIN_AUTH",
      entityId: user.id,
      ipAddress: ip,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        roleCode: user.role.code,
        roleName: user.role.name,
        permissions,
      },
    });

    setAdminSessionCookie(response, token);
    return response;
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json({ error: "Authentication error occurred." }, { status: 500 });
  }
}
