import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "bowling_sv_admin_session";

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "BowlingSV2026!";
}

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    `bowling-sv-secret-${getAdminPassword()}-tyniste`
  );
}

export function createSessionToken(): string {
  const issuedAt = Date.now().toString();
  const hmac = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`admin:${issuedAt}`)
    .digest("hex");
  return `${issuedAt}.${hmac}`;
}

export function verifySessionToken(token?: string | null): boolean {
  if (!token || !token.includes(".")) return false;
  const [issuedAt, signature] = token.split(".");
  if (!issuedAt || !signature) return false;

  const ts = Number(issuedAt);
  if (!Number.isFinite(ts)) return false;

  // Session valid for 30 days
  const maxAgeMs = 30 * 24 * 60 * 60 * 1000;
  if (Date.now() - ts > maxAgeMs) return false;

  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`admin:${issuedAt}`)
    .digest("hex");

  try {
    const sigBuf = Buffer.from(signature, "hex");
    const expBuf = Buffer.from(expected, "hex");
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  } catch {
    return false;
  }
}

export function verifyPasswordInput(input: string): boolean {
  const expected = getAdminPassword();
  const a = Buffer.from(String(input || ""));
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
