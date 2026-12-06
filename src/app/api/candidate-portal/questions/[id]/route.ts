import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidateApi } from "@/lib/candidate-auth";
import { sanitizeText } from "@/lib/utils";

const replySchema = z.object({
  answerText: z.string().trim().min(2).max(2000).optional(),
  status: z.enum(["ANSWERED", "HIDDEN"]).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireCandidateApi();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = replySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "कृपया मान्य जवाब दर्ज करें।" }, { status: 400 });
  }

  const question = await prisma.candidateQuestion.findUnique({
    where: { id },
    include: {
      candidate: { select: { id: true, fullName: true, fullNameHi: true, slug: true } },
    },
  });

  if (!question || question.candidateId !== auth.session.candidateId) {
    return NextResponse.json({ error: "सवाल नहीं मिला।" }, { status: 404 });
  }

  if (parsed.data.status === "HIDDEN") {
    const updated = await prisma.candidateQuestion.update({
      where: { id },
      data: { status: "HIDDEN" },
    });
    return NextResponse.json({ question: updated });
  }

  const cleanAnswer = sanitizeText(parsed.data.answerText, 2000);
  if (cleanAnswer.length < 2) {
    return NextResponse.json({ error: "कृपया कम से कम 2 अक्षरों का जवाब लिखें।" }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const q = await tx.candidateQuestion.update({
      where: { id },
      data: {
        answerText: cleanAnswer,
        status: "ANSWERED",
        answeredAt: new Date(),
      },
    });

    // Notify the voter's device with the candidate's reply!
    const candLabel = question.candidate.fullNameHi || question.candidate.fullName;
    await tx.deviceNotification.create({
      data: {
        deviceIdHash: question.askerDeviceHash,
        type: "QUESTION_ANSWERED",
        title: `${candLabel} ने आपके सवाल का जवाब दिया है!`,
        message: cleanAnswer.slice(0, 220),
        linkUrl: `/candidate/${question.candidate.slug}#qa-section`,
      },
    });

    return q;
  });

  return NextResponse.json({ success: true, question: updated });
}
