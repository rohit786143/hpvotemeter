import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { logAdminActivity } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/utils";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(10).max(2000),
});

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`contact:${ip}`, 5, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "बहुत अधिक संदेश भेजे गए हैं। कृपया एक घंटे बाद पुनः प्रयास करें।" },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "कृपया नाम, मान्य ईमेल, विषय और संदेश सही से भरें।" },
      { status: 400 }
    );
  }

  await logAdminActivity({
    action: "CONTACT_INQUIRY_RECEIVED",
    entityType: "CONTACT_INQUIRY",
    details: {
      name: sanitizeText(parsed.data.name, 100),
      email: parsed.data.email,
      subject: sanitizeText(parsed.data.subject, 150),
      message: sanitizeText(parsed.data.message, 2000),
    },
    ipAddress: ip,
  });

  return NextResponse.json({
    success: true,
    message: "आपका संदेश सफलतापूर्वक प्राप्त हो गया है। हमारी टीम शीघ्र ही संपर्क करेगी।",
  });
}
