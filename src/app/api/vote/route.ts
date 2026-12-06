import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  DEVICE_COOKIE_NAME,
  attachDeviceCookie,
  generateDeviceId,
  hashDeviceId,
  isValidDeviceId,
  maskDeviceHash,
} from "@/lib/device";
import { checkRateLimit, getClientIp, verifyTurnstileToken } from "@/lib/rate-limit";

const voteSchema = z.object({
  pollId: z.string().min(1),
  constituencyId: z.string().min(1),
  candidateId: z.string().min(1),
  panchayatId: z.string().optional().nullable(),
  turnstileToken: z.string().optional(),
});

const DUPLICATE_VOTE_MESSAGE =
  "आप पहले ही एक विधानसभा में अपना वोट दर्ज कर चुके हैं। एक मतदाता किसी दूसरी विधानसभा या दोबारा वोट नहीं दे सकता।";

const SUCCESS_VOTE_MESSAGE = "आपकी राय सफलतापूर्वक दर्ज हो गई है। धन्यवाद!";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const pollSettings = await prisma.pollSettings.findUnique({ where: { id: "default" } });
    const hourlyLimit = pollSettings?.maxVotesPerIpPerHour ?? 60;

    const rl = checkRateLimit(`vote:${ip}`, hourlyLimit, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: "बहुत अधिक प्रयास किए गए हैं। कृपया कुछ समय बाद पुनः प्रयास करें।",
          code: "RATE_LIMITED",
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = voteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "अमान्य वोट डेटा। कृपया पुनः प्रयास करें।", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { pollId, constituencyId, candidateId, panchayatId, turnstileToken } = parsed.data;

    if (pollSettings?.enableCaptcha) {
      const captchaOk = await verifyTurnstileToken(turnstileToken, ip);
      if (!captchaOk) {
        return NextResponse.json(
          { error: "कृपया सुरक्षा सत्यापन (CAPTCHA) पूरा करें।", code: "CAPTCHA_FAILED" },
          { status: 400 }
        );
      }
    }

    // 1. Device identifier from first-party cookie (or generate new secure UUIDv4)
    const cookieDeviceId = request.cookies.get(DEVICE_COOKIE_NAME)?.value;
    let rawDeviceId: string;
    let shouldSetCookie = false;

    if (cookieDeviceId !== undefined) {
      if (!isValidDeviceId(cookieDeviceId)) {
        return NextResponse.json(
          { error: "अमान्य डिवाइस पहचानकर्ता। कृपया पेज रीफ्रेश करें।", code: "INVALID_DEVICE_ID" },
          { status: 400 }
        );
      }
      rawDeviceId = cookieDeviceId;
    } else {
      rawDeviceId = generateDeviceId();
      shouldSetCookie = true;
    }

    const deviceIdHash = hashDeviceId(rawDeviceId);
    const maskedDeviceId = maskDeviceHash(deviceIdHash);

    // 2. Validate active poll and constituency relationship
    const poll = await prisma.poll.findUnique({
      where: { id: pollId },
      include: {
        pollCandidates: { select: { candidateId: true } },
      },
    });

    if (!poll || poll.isDemo) {
      return NextResponse.json({ error: "यह पोल उपलब्ध नहीं है।", code: "POLL_NOT_FOUND" }, { status: 404 });
    }

    if (poll.constituencyId !== constituencyId) {
      return NextResponse.json(
        { error: "पोल और विधानसभा क्षेत्र मेल नहीं खाते।", code: "CONSTITUENCY_MISMATCH" },
        { status: 400 }
      );
    }

    const now = new Date();
    if (poll.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "यह पोल वर्तमान में सक्रिय नहीं है।", code: "POLL_NOT_ACTIVE" },
        { status: 403 }
      );
    }

    if (now < poll.startTime) {
      return NextResponse.json(
        { error: "यह पोल अभी शुरू नहीं हुआ है।", code: "POLL_NOT_STARTED" },
        { status: 403 }
      );
    }

    if (now > poll.endTime) {
      return NextResponse.json(
        { error: "इस पोल की समय-सीमा समाप्त हो चुकी है।", code: "POLL_CLOSED" },
        { status: 403 }
      );
    }

    // 3. Validate candidate belongs to the same constituency & is published
    const candidate = await prisma.candidate.findUnique({
      where: { id: candidateId },
      select: {
        id: true,
        fullName: true,
        fullNameHi: true,
        constituencyId: true,
        isPublished: true,
        isArchived: true,
        constituency: { select: { nameHi: true, slug: true } },
      },
    });

    if (!candidate || !candidate.isPublished || candidate.isArchived) {
      return NextResponse.json(
        { error: "चयनित उम्मीदवार उपलब्ध नहीं है।", code: "CANDIDATE_NOT_FOUND" },
        { status: 404 }
      );
    }

    if (candidate.constituencyId !== constituencyId) {
      return NextResponse.json(
        {
          error: "आप किसी अन्य विधानसभा क्षेत्र के उम्मीदवार को वोट नहीं दे सकते।",
          code: "CANDIDATE_CONSTITUENCY_MISMATCH",
        },
        { status: 400 }
      );
    }

    if (
      poll.pollCandidates.length > 0 &&
      !poll.pollCandidates.some((pc) => pc.candidateId === candidateId)
    ) {
      return NextResponse.json(
        { error: "यह उम्मीदवार इस पोल में शामिल नहीं है।", code: "CANDIDATE_NOT_IN_POLL" },
        { status: 400 }
      );
    }

    // 3b. Validate Panchayat selection if this constituency has active panchayats
    const constituencyPanchayatCount = await prisma.panchayat.count({
      where: { constituencyId, isActive: true },
    });
    let validatedPanchayatId: string | null = null;
    if (constituencyPanchayatCount > 0) {
      if (!panchayatId) {
        return NextResponse.json(
          { error: "कृपया वोट दर्ज करने से पहले सूची से अपनी पंचायत / वार्ड चुनें।", code: "PANCHAYAT_REQUIRED" },
          { status: 400 }
        );
      }
      const pRow = await prisma.panchayat.findFirst({
        where: { id: panchayatId, constituencyId, isActive: true },
        select: { id: true },
      });
      if (!pRow) {
        return NextResponse.json(
          { error: "चयनित पंचायत इस विधानसभा क्षेत्र से मेल नहीं खाती।", code: "INVALID_PANCHAYAT" },
          { status: 400 }
        );
      }
      validatedPanchayatId = pRow.id;
    }

    // 4. Enforce global 1-Vote-Per-Device across ALL 68 Vidhan Sabha constituencies
    const existingAnyVote = await prisma.vote.findFirst({
      where: { deviceIdHash, isDemo: false },
      include: {
        constituency: { select: { id: true, number: true, nameHi: true } },
      },
    });

    if (existingAnyVote) {
      await prisma.deviceVotingRecord
        .updateMany({
          where: { deviceIdHash },
          data: {
            duplicateAttempts: { increment: 1 },
            lastAttemptAt: new Date(),
          },
        })
        .catch(() => {});

      const msg =
        existingAnyVote.constituencyId === constituencyId
          ? `आप इस विधानसभा (#${existingAnyVote.constituency.number} ${existingAnyVote.constituency.nameHi}) में पहले ही अपना वोट दर्ज कर चुके हैं। एक मतदाता केवल एक बार वोट दे सकता है।`
          : `आप पहले ही विधानसभा #${existingAnyVote.constituency.number} ${existingAnyVote.constituency.nameHi} में अपना वोट दर्ज कर चुके हैं। एक मतदाता किसी दूसरी विधानसभा के उम्मीदवार को वोट नहीं दे सकता।`;

      const dupResponse = NextResponse.json(
        { error: msg, code: "DUPLICATE_VOTE" },
        { status: 409 }
      );
      if (shouldSetCookie) attachDeviceCookie(dupResponse, rawDeviceId);
      return dupResponse;
    }

    // 4b. Atomic transaction with DB-level UNIQUE(pollId, deviceIdHash) enforcement
    try {
      await prisma.$transaction(async (tx) => {
        await tx.vote.create({
          data: {
            pollId: poll.id,
            constituencyId,
            candidateId,
            panchayatId: validatedPanchayatId,
            deviceIdHash,
            isDemo: false,
          },
        });

        await tx.deviceVotingRecord.create({
          data: {
            maskedDeviceId,
            deviceIdHash,
            pollId: poll.id,
            constituencyId,
            candidateId,
            status: "VALID",
            duplicateAttempts: 0,
            isDemo: false,
          },
        });

        await tx.deviceNotification.create({
          data: {
            deviceIdHash,
            type: "VOTE_CONFIRMED",
            title: `${candidate.constituency.nameHi} विधानसभा में आपका वोट दर्ज हुआ!`,
            message: `आपने ${candidate.fullNameHi || candidate.fullName} के लिए अपनी राय दर्ज की है। लाइव अपडेट और उम्मीदवार के जवाबों के लिए नोटिफिकेशन चालू हैं।`,
            linkUrl: `/constituency/${candidate.constituency.slug}`,
          },
        });
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        // Duplicate vote attempt — record attempt count without incrementing valid votes
        await prisma.deviceVotingRecord
          .updateMany({
            where: { pollId: poll.id, deviceIdHash },
            data: {
              duplicateAttempts: { increment: 1 },
              lastAttemptAt: new Date(),
            },
          })
          .catch(() => {});

        const dupResponse = NextResponse.json(
          { error: DUPLICATE_VOTE_MESSAGE, code: "DUPLICATE_VOTE" },
          { status: 409 }
        );
        if (shouldSetCookie) attachDeviceCookie(dupResponse, rawDeviceId);
        return dupResponse;
      }
      throw err;
    }

    // 5. Return fresh server-aggregated poll counts
    const [grouped, totalValidVotes] = await Promise.all([
      prisma.vote.groupBy({
        by: ["candidateId"],
        where: { pollId: poll.id, isDemo: false },
        _count: { id: true },
      }),
      prisma.vote.count({ where: { pollId: poll.id, isDemo: false } }),
    ]);

    const response = NextResponse.json(
      {
        success: true,
        message: SUCCESS_VOTE_MESSAGE,
        votedCandidateId: candidateId,
        totalValidVotes,
        counts: grouped.map((g) => ({
          candidateId: g.candidateId,
          votes: g._count.id,
        })),
      },
      { status: 201 }
    );

    if (shouldSetCookie) {
      attachDeviceCookie(response, rawDeviceId);
    }
    return response;
  } catch (error) {
    console.error("Vote API error:", error);
    return NextResponse.json(
      { error: "वोट दर्ज करते समय तकनीकी त्रुटि हुई। कृपया पुनः प्रयास करें।" },
      { status: 500 }
    );
  }
}
