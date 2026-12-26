import crypto from "node:crypto";
import { cookies, headers } from "next/headers";

const SESSION_COOKIE = "forever_studio_session";
const ACCESS_COOKIE_PREFIX = "forever_access_";

function getSecret(): string {
  return process.env.SESSION_SECRET || "forever-dev-session-secret-change-in-production";
}

export interface StudioSession {
  userId: string;
  email: string;
  name: string;
  studioId: string;
  role: "owner" | "editor" | "viewer";
  mode: "demo" | "supabase";
  issuedAt: number;
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
}

function verify(payload: string, signature: string): boolean {
  const expected = sign(payload);
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(session: StudioSession): string {
  const encoded = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  const sig = sign(encoded);
  return `${encoded}.${sig}`;
}

export function parseSessionToken(token?: string | null): StudioSession | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!verify(encoded, sig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as StudioSession;
    // 7-day TTL
    if (Date.now() - parsed.issuedAt > 1000 * 60 * 60 * 24 * 7) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getStudioSession(): Promise<StudioSession | null> {
  const store = await cookies();
  return parseSessionToken(store.get(SESSION_COOKIE)?.value);
}

async function shouldUseSecureCookie(): Promise<boolean> {
  if (process.env.FORCE_SECURE_COOKIES === "true") return true;
  if (process.env.NODE_ENV !== "production") return false;
  try {
    const h = await headers();
    const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
    if (proto) return proto === "https";
    const origin = h.get("origin") || h.get("referer") || "";
    if (origin.startsWith("https://")) return true;
    return false;
  } catch {
    return false;
  }
}

export async function setStudioSessionCookie(session: StudioSession): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: await shouldUseSecureCookie(),
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearStudioSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** Secure password verification cookie for private weddings & private events */
export async function grantAccessCookie(scopeKey: string): Promise<void> {
  const store = await cookies();
  const payload = Buffer.from(
    JSON.stringify({ scopeKey, exp: Date.now() + 1000 * 60 * 60 * 24 * 3 }),
    "utf8"
  ).toString("base64url");
  const token = `${payload}.${sign(payload)}`;
  store.set(`${ACCESS_COOKIE_PREFIX}${scopeKey}`, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: await shouldUseSecureCookie(),
    path: "/",
    maxAge: 60 * 60 * 24 * 3,
  });
}

export async function hasAccessCookie(scopeKey: string): Promise<boolean> {
  const store = await cookies();
  const token = store.get(`${ACCESS_COOKIE_PREFIX}${scopeKey}`)?.value;
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  if (!verify(parts[0], parts[1])) return false;
  try {
    const parsed = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")) as {
      scopeKey: string;
      exp: number;
    };
    return parsed.scopeKey === scopeKey && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function hashPassword(plain: string): string {
  return crypto.createHash("sha256").update(`${getSecret()}:${plain}`).digest("hex");
}

export function safeComparePassword(input: string, stored?: string): boolean {
  if (!stored) return true;
  const a = Buffer.from(input);
  const b = Buffer.from(stored);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

