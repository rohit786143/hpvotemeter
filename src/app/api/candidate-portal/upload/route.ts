import { NextRequest, NextResponse } from "next/server";
import { requireCandidateApi } from "@/lib/candidate-auth";
import { uploadCandidateImage } from "@/lib/upload";

export async function POST(request: NextRequest) {
  const auth = await requireCandidateApi();
  if (auth.error) return auth.error;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "कोई इमेज फ़ाइल नहीं मिली।" }, { status: 400 });
    }
    const result = await uploadCandidateImage(file);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Upload failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
