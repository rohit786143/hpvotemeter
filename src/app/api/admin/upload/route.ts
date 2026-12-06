import { NextRequest, NextResponse } from "next/server";
import { logAdminActivity, requireAdminApi } from "@/lib/auth";
import { uploadCandidateImage } from "@/lib/upload";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi("candidates:manage");
  if (auth.error) return auth.error;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const result = await uploadCandidateImage(file);

    await logAdminActivity({
      adminUserId: auth.session.userId,
      action: "UPLOAD_CANDIDATE_IMAGE",
      entityType: "MEDIA",
      details: { provider: result.provider, photoUrl: result.photoUrl },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Image upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
