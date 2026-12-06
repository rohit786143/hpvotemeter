import { NextResponse } from "next/server";
import { getLiveElectionSummary } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const summary = await getLiveElectionSummary();
    return NextResponse.json(summary, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("Failed to fetch live election summary:", error);
    return NextResponse.json({ error: "Failed to load live summary" }, { status: 500 });
  }
}
