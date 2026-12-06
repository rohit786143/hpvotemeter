import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  DEVICE_COOKIE_NAME,
  attachDeviceCookie,
  generateDeviceId,
  hashDeviceId,
  hashMobileNumber,
  isValidDeviceId,
} from "@/lib/device";
import { normalizeCandidateName, sanitizeText } from "@/lib/utils";
import { checkRateLimit, getClientIp, verifyTurnstileToken } from "@/lib/rate-limit";

const suggestionSchema = z.object({
  constituencyId: z.string().min(1),
  candidateName: z.string().trim().min(2, "उम्मीदवार का पूरा नाम आवश्यक है।").max(120),
  partyName: z.string().trim().max(100).optional().or(z.literal("")),
  reason: z.string().trim().max(600).optional().or(z.literal("")),
  requesterName: z.string().trim().max(100).optional().or(z.literal("")),
  requesterMobile: z
    .string()
    .trim()
    .regex(/^(\+91[\-\s]?)?[6-9]\d{9}$/, "कृपया मान्य 10-अंकीय मोबाइल नंबर दर्ज करें।")
    .optional()
    .or(z.literal("")),
  consentGiven: z.literal(true, {
    message: "कृपया सहमति चेकबॉक्स चुनें।",
  }),
  turnstileToken: z.string().optional(),
});

const SUCCESS_MESSAGE =
  "धन्यवाद! आपका सुझाव Vote Meter Admin Team तक पहुंच गया है। सत्यापन के बाद नाम उम्मीदवार सूची में शामिल किया जा सकता है।";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const constituencyId = searchParams.get("constituencyId");
  const limit = Math.min(Number(searchParams.get("limit") || 20), 50);

  const suggestions = await prisma.candidateSuggestion.findMany({
    where: {
      ...(constituencyId ? { constituencyId } : {}),
      status: { in: ["PENDING", "VERIFICATION_REQUESTED", "APPROVED", "REJECTED"] },
      uniqueRequestCount: { gt: 0 },
    },
    orderBy: [{ uniqueRequestCount: "desc" }, { latestSuggestedAt: "desc" }],
    take: limit,
    select: {
      id: true,
      displayName: true,
      partyName: true,
      uniqueRequestCount: true,
      status: true,
      latestSuggestedAt: true,
      constituency: {
        select: { id: true, number: true, name: true, nameHi: true, district: true, slug: true },
      },
    },
  });

  return NextResponse.json({ suggestions });
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const pollSettings = await prisma.pollSettings.findUnique({ where: { id: "default" } });
    const dailyLimit = pollSettings?.maxSuggestionsPerDay ?? 10;

    const rl = checkRateLimit(`suggest:${ip}`, dailyLimit, 24 * 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "आपने आज के लिए अधिकतम सुझाव सीमा पूरी कर ली है। कृपया कल पुनः प्रयास करें।" },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = suggestionSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = Object.values(parsed.error.flatten().fieldErrors).flat()[0];
      return NextResponse.json(
        { error: firstError || "कृपया सभी आवश्यक विवरण सही से भरें।", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      constituencyId,
      candidateName,
      partyName,
      reason,
      requesterName,
      requesterMobile,
      turnstileToken,
    } = parsed.data;

    if (pollSettings?.enableCaptcha) {
      const captchaOk = await verifyTurnstileToken(turnstileToken, ip);
      if (!captchaOk) {
        return NextResponse.json({ error: "कृपया सुरक्षा सत्यापन (CAPTCHA) पूरा करें।" }, { status: 400 });
      }
    }

    const constituency = await prisma.constituency.findUnique({
      where: { id: constituencyId },
      select: { id: true },
    });
    if (!constituency) {
      return NextResponse.json({ error: "चयनित विधानसभा क्षेत्र मान्य नहीं है।" }, { status: 404 });
    }

    const cleanName = sanitizeText(candidateName, 120);
    const normalizedName = normalizeCandidateName(cleanName);
    if (normalizedName.length < 2) {
      return NextResponse.json({ error: "कृपया उम्मीदवार का मान्य नाम दर्ज करें।" }, { status: 400 });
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

    const requesterDeviceHash = hashDeviceId(rawDeviceId);
    const requesterMobileHash =
      requesterMobile && requesterMobile.trim().length >= 10
        ? hashMobileNumber(requesterMobile)
        : null;

    const result = await prisma.$transaction(async (tx) => {
      // Upsert grouped suggestion by (constituencyId, normalizedName)
      let suggestion = await tx.candidateSuggestion.findUnique({
        where: {
          constituencyId_normalizedName: {
            constituencyId,
            normalizedName,
          },
        },
      });

      if (!suggestion) {
        suggestion = await tx.candidateSuggestion.create({
          data: {
            constituencyId,
            normalizedName,
            displayName: cleanName,
            partyName: sanitizeText(partyName, 100) || null,
            uniqueRequestCount: 0,
            status: "PENDING",
          },
        });
      }

      // Check duplicate from same device OR same optional mobile number
      const duplicateCheck = await tx.suggestionRequest.findFirst({
        where: {
          suggestionId: suggestion.id,
          OR: [
            { requesterDeviceHash },
            ...(requesterMobileHash ? [{ requesterMobileHash }] : []),
          ],
        },
        select: { id: true },
      });

      if (duplicateCheck) {
        return { duplicate: true, suggestion };
      }

      await tx.suggestionRequest.create({
        data: {
          suggestionId: suggestion.id,
          requesterDeviceHash,
          requesterMobileHash,
          requesterName: sanitizeText(requesterName, 100) || null,
          partyName: sanitizeText(partyName, 100) || null,
          reason: sanitizeText(reason, 600) || null,
          consentGiven: true,
          isValidUnique: true,
        },
      });

      const updated = await tx.candidateSuggestion.update({
        where: { id: suggestion.id },
        data: {
          uniqueRequestCount: { increment: 1 },
          latestSuggestedAt: new Date(),
          ...(partyName && !suggestion.partyName ? { partyName: sanitizeText(partyName, 100) } : {}),
        },
      });

      return { duplicate: false, suggestion: updated };
    });

    if (result.duplicate) {
      const resp = NextResponse.json(
        {
          success: true,
          duplicate: true,
          message:
            "आप इस उम्मीदवार के लिए पहले ही सुझाव दर्ज कर चुके हैं। एक उपयोगकर्ता से एक ही नाम के लिए एक ही सुझाव गिना जाता है।",
          suggestion: {
            id: result.suggestion.id,
            displayName: result.suggestion.displayName,
            uniqueRequestCount: result.suggestion.uniqueRequestCount,
            status: result.suggestion.status,
          },
        },
        { status: 200 }
      );
      if (shouldSetCookie) attachDeviceCookie(resp, rawDeviceId);
      return resp;
    }

    const resp = NextResponse.json(
      {
        success: true,
        duplicate: false,
        message: SUCCESS_MESSAGE,
        suggestion: {
          id: result.suggestion.id,
          displayName: result.suggestion.displayName,
          uniqueRequestCount: result.suggestion.uniqueRequestCount,
          status: result.suggestion.status,
        },
      },
      { status: 201 }
    );
    if (shouldSetCookie) attachDeviceCookie(resp, rawDeviceId);
    return resp;
  } catch (error) {
    console.error("Suggestion API error:", error);
    return NextResponse.json(
      { error: "सुझाव दर्ज करते समय त्रुटि हुई। कृपया पुनः प्रयास करें।" },
      { status: 500 }
    );
  }
}
