import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

const MIME_MAP: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!segments || segments.length === 0) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // Strictly prevent path traversal
  if (segments.some((s) => s.includes("..") || s.includes("\\") || s.includes("/"))) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const uploadsRoot = path.resolve(process.cwd(), "public", "uploads");
  const resolvedPath = path.resolve(uploadsRoot, ...segments);

  if (!resolvedPath.startsWith(uploadsRoot + path.sep)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const ext = path.extname(resolvedPath).toLowerCase();
  const contentType = MIME_MAP[ext];
  if (!contentType) {
    return new NextResponse("Unsupported Media Type", { status: 415 });
  }

  try {
    const fileBuffer = await readFile(resolvedPath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Not Found", { status: 404 });
  }
}
