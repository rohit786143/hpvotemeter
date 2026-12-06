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
} from "@/lib/device";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getStateOpinionPolls } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const cookieDeviceId = request.cookies.get(DEVICE_COOKIE_NAME)?.value;
  const deviceIdHash = isValidDeviceId(cookieDeviceId) ? hashDeviceId(cookieDeviceId) : null;
  const polls = await getStateOpinionPolls(deviceIdHash);
  return NextResponse.json(
    { polls },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

const stateVoteSchema = z.object({
  statePollId: z.string().min(1),
  optionId: z.string().min(1),
  constituencyId: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`state-vote:${ip}`, 60, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "बहुत अधिक प्रयास किए गए हैं। कृपया कुछ समय बाद पुनः प्रयास करें।" },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = stateVoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "अमान्य वोट डेटा।" }, { status: 400 });
    }

    const { statePollId, optionId, constituencyId } = parsed.data;

    const cookieDeviceId = request.cookies.get(DEVICE_COOKIE_NAME)?.value;
    let rawDeviceId: string;
    let shouldSetCookie = false;

    if (cookieDeviceId !== undefined) {
      if (!isValidDeviceId(cookieDeviceId)) {
        return NextResponse.json({ error: "अमान्य डिवाइस पहचानकर्ता।" }, { status: 400 });
      }
      rawDeviceId = cookieDeviceId;
    } else {
      rawDeviceId = generateDeviceId();
      shouldSetCookie = true;
    }

    const deviceIdHash = hashDeviceId(rawDeviceId);

    const poll = await prisma.statePoll.findUnique({ where: { id: statePollId } });
    if (!poll || poll.status !== "ACTIVE") {
      return NextResponse.json({ error: "यह पोल वर्तमान में सक्रिय नहीं है।" }, { status: 403 });
    }

    const option = await prisma.statePollOption.findFirst({
      where: { id: optionId, statePollId, isActive: true },
    });
    if (!option) {
      return NextResponse.json({ error: "चयनित विकल्प मान्य नहीं है।" }, { status: 404 });
    }

    try {
      await prisma.statePollVote.create({
        data: {
          statePollId,
          optionId,
          constituencyId: constituencyId || null,
          deviceIdHash,
        },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        const dupRes = NextResponse.json(
          {
            error: "आप इस पोल में पहले ही अपनी राय दर्ज कर चुके हैं। एक डिवाइस से एक पोल में केवल एक वोट स्वीकार किया जाता है।",
            code: "DUPLICATE_VOTE",
          },
          { status: 409 }
        );
        if (shouldSetCookie) attachDeviceCookie(dupRes, rawDeviceId);
        return dupRes;
      }
      throw err;
    }

    const grouped = await prisma.statePollVote.groupBy({
      by: ["optionId"],
      where: { statePollId },
      _count: { id: true },
    });

    const totalVotes = grouped.reduce((acc, g) => acc + g._count.id, 0);

    const response = NextResponse.json(
      {
        success: true,
        message: "आपकी राय सफलतापूर्वक दर्ज हो गई है। धन्यवाद!",
        votedOptionId: optionId,
        totalVotes,
        counts: grouped.map((g) => ({ optionId: g.optionId, votes: g._count.id })),
      },
      { status: 201 }
    );
    if (shouldSetCookie) attachDeviceCookie(response, rawDeviceId);
    return response;
  } catch (err) {
    console.error("State poll vote error:", err);
    return NextResponse.json(
      { error: "वोट दर्ज करते समय तकनीकी त्रुटि हुई।" },
      { status: 500 }
    );
  }
}
