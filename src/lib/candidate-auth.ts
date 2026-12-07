import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";

export const CANDIDATE_SESSION_COOKIE = "vm_candidate_session";

function getSecretBytes(): Uint8Array {
  const secret =
    process.env.SESSION_SECRET ||
    process.env.JWT_SECRET ||
    "votemeter-dev-only-session-secret-change-in-prod";
  return new TextEncoder().encode(`candidate:${secret}`);
}

export interface CandidateSessionPayload {
  candidateId: string;
  slug: string;
  fullName: string;
  loginEmail: string;
  constituencyId: string;
}

export async function createCandidateSessionToken(
  payload: CandidateSessionPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecretBytes());
}

export async function verifyCandidateSessionToken(
  token: string
): Promise<CandidateSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretBytes());
    if (typeof payload.candidateId !== "string") return null;
    return {
      candidateId: payload.candidateId,
      slug: String(payload.slug || ""),
      fullName: String(payload.fullName || ""),
      loginEmail: String(payload.loginEmail || ""),
      constituencyId: String(payload.constituencyId || ""),
    };
  } catch {
    return null;
  }
}

export async function getCandidateSession(): Promise<CandidateSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CANDIDATE_SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await verifyCandidateSessionToken(token);
  if (!session) return null;

  const cand = await prisma.candidate.findUnique({
    where: { id: session.candidateId },
    select: {
      id: true,
      slug: true,
      fullName: true,
      loginEmail: true,
      constituencyId: true,
      isPremium: true,
      isArchived: true,
    },
  });

  if (!cand || !cand.isPremium || cand.isArchived || !cand.loginEmail) return null;

  return {
    candidateId: cand.id,
    slug: cand.slug,
    fullName: cand.fullName,
    loginEmail: cand.loginEmail,
    constituencyId: cand.constituencyId,
  };
}

export async function requireCandidateApi(): Promise<
  { session: CandidateSessionPayload; error?: never } | { session?: never; error: NextResponse }
> {
  const session = await getCandidateSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: "Unauthorized. Premium candidate login required." },
        { status: 401 }
      ),
    };
  }
  return { session };
}

export function setCandidateSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set({
    name: CANDIDATE_SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
}

export function clearCandidateSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: CANDIDATE_SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
