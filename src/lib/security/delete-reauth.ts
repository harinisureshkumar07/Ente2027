import crypto from "crypto";
import type { NextResponse } from "next/server";

export const DELETE_REAUTH_COOKIE = "ente_delete_reauth";
const REAUTH_TTL_MS = 5 * 60 * 1000;

function getReauthSecret(): string | null {
  const configured =
    process.env.DELETE_REAUTH_SECRET ??
    process.env.SUPABASE_SECRET_KEY ??
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (configured) return configured;

  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!projectUrl) return null;
  return crypto
    .createHash("sha256")
    .update(`ente27-reauth:${projectUrl}`)
    .digest("hex");
}

export function createDeleteReauthToken(userId: string): string | null {
  const secret = getReauthSecret();
  if (!secret) return null;
  const issuedAt = Date.now().toString();
  const nonce = crypto.randomBytes(12).toString("hex");
  const payload = `${userId}:${issuedAt}:${nonce}`;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyDeleteReauthToken(
  token: string | undefined,
  expectedUserId: string
): boolean {
  const secret = getReauthSecret();
  if (!secret || !token) return false;

  const dotIdx = token.lastIndexOf(".");
  if (dotIdx <= 0) return false;

  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  const [userId, issuedAtStr] = payload.split(":");
  if (userId !== expectedUserId) return false;
  const issuedAt = Number(issuedAtStr);
  if (!Number.isFinite(issuedAt)) return false;

  return Date.now() - issuedAt <= REAUTH_TTL_MS;
}

export function attachDeleteReauthCookie(
  response: NextResponse,
  userId: string
): boolean {
  const token = createDeleteReauthToken(userId);
  if (!token) return false;

  response.cookies.set(DELETE_REAUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 300,
  });
  return true;
}
