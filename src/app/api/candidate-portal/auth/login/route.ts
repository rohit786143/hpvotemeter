import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth";
import {
  createCandidateSessionToken,
  setCandidateSessionCookie,
} from "@/lib/candidate-auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const loginSchema = z.object({
  loginId: z.string().trim().min(3),
  password: z.string().min(6),
});

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`cand-login:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "बहुत अधिक लॉगिन प्रयास। कृपया 15 मिनट बाद पुनः प्रयास करें।" },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "कृपया मान्य लॉगिन आईडी और पासवर्ड दर्ज करें।" },
      { status: 400 }
    );
  }

  const loginEmail = parsed.data.loginId.toLowerCase();
  const candidate = await prisma.candidate.findUnique({
    where: { loginEmail },
    select: {
      id: true,
      slug: true,
      fullName: true,
      loginEmail: true,
      passwordHash: true,
      constituencyId: true,
      isPremium: true,
      isArchived: true,
    },
  });

  if (
    !candidate ||
    !candidate.passwordHash ||
    !candidate.loginEmail ||
    !verifyPassword(parsed.data.password, candidate.passwordHash)
  ) {
    return NextResponse.json({ error: "अमान्य लॉगिन आईडी या पासवर्ड।" }, { status: 401 });
  }

  if (!candidate.isPremium || candidate.isArchived) {
    return NextResponse.json(
      { error: "आपका प्रीमियम उम्मीदवार खाता अभी सक्रिय नहीं है। कृपया Vote Meter Admin से संपर्क करें।" },
      { status: 403 }
    );
  }

  const token = await createCandidateSessionToken({
    candidateId: candidate.id,
    slug: candidate.slug,
    fullName: candidate.fullName,
    loginEmail: candidate.loginEmail,
    constituencyId: candidate.constituencyId,
  });

  await prisma.candidate.update({
    where: { id: candidate.id },
    data: { lastLoginAt: new Date() },
  });

  const response = NextResponse.json({
    success: true,
    candidate: {
      id: candidate.id,
      slug: candidate.slug,
      fullName: candidate.fullName,
      loginEmail: candidate.loginEmail,
    },
  });
  setCandidateSessionCookie(response, token);
  return response;
}
