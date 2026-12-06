import { NextResponse } from "next/server";
import { clearCandidateSessionCookie } from "@/lib/candidate-auth";

export async function POST() {
  const response = NextResponse.json({ success: true });
  clearCandidateSessionCookie(response);
  return response;
}
