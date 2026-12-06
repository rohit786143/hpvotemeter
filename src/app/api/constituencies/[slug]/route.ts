import { NextRequest, NextResponse } from "next/server";
import { getConstituencyPageData } from "@/lib/queries";
import { DEVICE_COOKIE_NAME, hashDeviceId, isValidDeviceId } from "@/lib/device";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const cookieDeviceId = request.cookies.get(DEVICE_COOKIE_NAME)?.value;
  const deviceIdHash = isValidDeviceId(cookieDeviceId) ? hashDeviceId(cookieDeviceId) : null;

  const data = await getConstituencyPageData(slug, deviceIdHash);
  if (!data) {
    return NextResponse.json({ error: "Constituency not found" }, { status: 404 });
  }
  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
