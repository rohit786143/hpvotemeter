import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  DEVICE_COOKIE_NAME,
  attachDeviceCookie,
  generateDeviceId,
  hashDeviceId,
  isValidDeviceId,
} from "@/lib/device";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/utils";

const askSchema = z.object({
  candidateId: z.string().min(1),
  askerName: z.string().trim().max(80).optional().or(z.literal("")),
  questionText: z.string().trim().min(5, "कृपया कम से कम 5 अक्षरों का सवाल लिखें।").max(800),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const candidateId = searchParams.get("candidateId");
  if (!candidateId) {
    return NextResponse.json({ questions: [] });
  }

  const questions = await prisma.candidateQuestion.findMany({
    where: { candidateId, status: "ANSWERED" },
    orderBy: { answeredAt: "desc" },
    take: 30,
    select: {
      id: true,
      askerName: true,
      questionText: true,
      answerText: true,
      createdAt: true,
      answeredAt: true,
    },
  });

  return NextResponse.json({ questions });
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`ask-q:${ip}`, 15, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "बहुत अधिक सवाल भेजे गए हैं। कृपया कुछ समय बाद प्रयास करें।" },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = askSchema.safeParse(body);
  if (!parsed.success) {
    const firstErr = Object.values(parsed.error.flatten().fieldErrors).flat()[0];
    return NextResponse.json(
      { error: firstErr || "कृपया मान्य सवाल लिखें।" },
      { status: 400 }
    );
  }

  const candidate = await prisma.candidate.findUnique({
    where: { id: parsed.data.candidateId },
    select: { id: true, fullName: true, fullNameHi: true, isPremium: true, isPublished: true, isArchived: true },
  });

  if (!candidate || !candidate.isPublished || candidate.isArchived || !candidate.isPremium) {
    return NextResponse.json(
      { error: "यह सवाल-जवाब सुविधा केवल प्रीमियम उम्मीदवारों के लिए उपलब्ध है।" },
      { status: 403 }
    );
  }

  const cookieDeviceId = request.cookies.get(DEVICE_COOKIE_NAME)?.value;
  let rawDeviceId: string;
  let shouldSetCookie = false;
  if (cookieDeviceId && isValidDeviceId(cookieDeviceId)) {
    rawDeviceId = cookieDeviceId;
  } else {
    rawDeviceId = generateDeviceId();
    shouldSetCookie = true;
  }

  const askerDeviceHash = hashDeviceId(rawDeviceId);

  const created = await prisma.candidateQuestion.create({
    data: {
      candidateId: candidate.id,
      askerName: sanitizeText(parsed.data.askerName, 80) || "नागरिक",
      askerDeviceHash,
      questionText: sanitizeText(parsed.data.questionText, 800),
      status: "PENDING",
    },
  });

  const response = NextResponse.json(
    {
      success: true,
      message:
        "आपका सवाल उम्मीदवार के डैशबोर्ड पर भेज दिया गया है। जैसे ही वे जवाब देंगे, आपको नोटिफिकेशन मिल जाएगा!",
      questionId: created.id,
    },
    { status: 201 }
  );
  if (shouldSetCookie) attachDeviceCookie(response, rawDeviceId);
  return response;
}
