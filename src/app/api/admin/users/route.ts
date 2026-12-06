import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, logAdminActivity, requireAdminApi } from "@/lib/auth";
import { getClientIp } from "@/lib/rate-limit";

const createUserSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(2).max(100),
  password: z.string().min(8).max(120),
  roleId: z.string().min(1),
});

const updateUserSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(100).optional(),
  roleId: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(120).optional(),
});

export async function GET() {
  const auth = await requireAdminApi("users:manage");
  if (auth.error) return auth.error;

  const [users, roles] = await Promise.all([
    prisma.adminUser.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
        twoFactorEnabled: true,
        lastLoginAt: true,
        createdAt: true,
        role: { select: { id: true, code: true, name: true } },
      },
    }),
    prisma.adminRole.findMany({ orderBy: { code: "asc" } }),
  ]);

  return NextResponse.json({ users, roles });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi("users:manage");
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid admin user data", details: parsed.error.flatten() }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const exists = await prisma.adminUser.findUnique({ where: { email } });
  if (exists) {
    return NextResponse.json({ error: "An admin with this email already exists." }, { status: 409 });
  }

  const user = await prisma.adminUser.create({
    data: {
      email,
      name: parsed.data.name,
      passwordHash: hashPassword(parsed.data.password),
      roleId: parsed.data.roleId,
      isActive: true,
    },
    select: {
      id: true,
      email: true,
      name: true,
      isActive: true,
      role: { select: { id: true, code: true, name: true } },
    },
  });

  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "CREATE_ADMIN_USER",
    entityType: "ADMIN_USER",
    entityId: user.id,
    details: { email: user.email, role: user.role.code },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ user }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminApi("users:manage");
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const { id, password, ...rest } = parsed.data;
  if (id === auth.session.userId && rest.isActive === false) {
    return NextResponse.json({ error: "You cannot deactivate your own active admin account." }, { status: 400 });
  }

  const updated = await prisma.adminUser.update({
    where: { id },
    data: {
      ...rest,
      ...(password ? { passwordHash: hashPassword(password) } : {}),
    },
    select: {
      id: true,
      email: true,
      name: true,
      isActive: true,
      role: { select: { id: true, code: true, name: true } },
    },
  });

  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "UPDATE_ADMIN_USER",
    entityType: "ADMIN_USER",
    entityId: id,
    details: { ...rest, passwordChanged: Boolean(password) },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ user: updated });
}
