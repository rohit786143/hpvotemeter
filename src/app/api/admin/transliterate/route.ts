import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { fallbackHinglishToHindi } from "@/lib/transliterate";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const text = (searchParams.get("text") || "").trim();
  if (!text) {
    return NextResponse.json({ hindi: "" });
  }

  // If already contains Devanagari characters, return as-is
  if (/[\u0900-\u097F]/.test(text)) {
    return NextResponse.json({ hindi: text });
  }

  try {
    const words = text.split(/\s+/).filter(Boolean);
    const convertedWords = await Promise.all(
      words.map(async (word) => {
        try {
          const url = `https://inputtools.google.com/request?text=${encodeURIComponent(
            word
          )}&itc=hi-t-i0-und&num=1&cp=0&cs=1&ie=utf-8&oe=utf-8&app=demopage`;
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 2500);
          const res = await fetch(url, { signal: controller.signal });
          clearTimeout(timer);

          if (!res.ok) return fallbackHinglishToHindi(word);
          const data = (await res.json()) as [string, Array<[string, string[]]>];
          const suggestion = data?.[1]?.[0]?.[1]?.[0];
          return suggestion || fallbackHinglishToHindi(word);
        } catch {
          return fallbackHinglishToHindi(word);
        }
      })
    );

    return NextResponse.json({ hindi: convertedWords.join(" ") });
  } catch {
    return NextResponse.json({ hindi: fallbackHinglishToHindi(text) });
  }
}
