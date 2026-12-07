import { createHmac, randomUUID } from "crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

export const DEVICE_COOKIE_NAME = "vm_device_id";
const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getDeviceHmacSecret(): string {
  const secret =
    process.env.DEVICE_HMAC_SECRET ||
    process.env.DEVICE_HASH_SECRET ||
    process.env.SESSION_SECRET ||
    process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("DEVICE_HMAC_SECRET must be set in production");
    }
    return "votemeter-dev-only-device-hmac-secret-change-in-prod";
  }
  return secret;
}

export function isValidDeviceId(value: string | undefined | null): value is string {
  return typeof value === "string" && UUID_V4_REGEX.test(value);
}

export function generateDeviceId(): string {
  return randomUUID();
}

/**
 * Computes a keyed HMAC-SHA256 hash of the raw device identifier.
 * Only this hash is stored in the database for duplicate prevention.
 */
export function hashDeviceId(rawDeviceId: string): string {
  return createHmac("sha256", getDeviceHmacSecret())
    .update(rawDeviceId)
    .digest("hex");
}

/**
 * Computes a keyed HMAC-SHA256 hash of an optional mobile number for deduplicating
 * candidate suggestions without storing raw phone numbers in plain text.
 */
export function hashMobileNumber(mobile: string): string {
  const digits = mobile.replace(/\D/g, "").slice(-10);
  return createHmac("sha256", getDeviceHmacSecret())
    .update(`mobile:${digits}`)
    .digest("hex");
}

/**
 * Produces a privacy-safe masked reference for Admin Device Voting Records.
 * Never reveals the raw device cookie.
 */
export function maskDeviceHash(deviceIdHash: string): string {
  const head = deviceIdHash.slice(0, 6).toUpperCase();
  const tail = deviceIdHash.slice(-4).toUpperCase();
  return `VM-${head}-****-${tail}`;
}

export async function readDeviceIdFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  const val = cookieStore.get(DEVICE_COOKIE_NAME)?.value;
  return isValidDeviceId(val) ? val : null;
}

export function attachDeviceCookie(response: NextResponse, deviceId: string): void {
  response.cookies.set({
    name: DEVICE_COOKIE_NAME,
    value: deviceId,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365 * 2, // 2 years
  });
}
