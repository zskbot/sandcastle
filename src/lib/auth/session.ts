import { cookies } from "next/headers";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const SESSION_COOKIE = "sandcastle_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;
const encoder = new TextEncoder();

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set");
  return secret;
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function getSigningKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function sign(payload: string, expiresAt: number): Promise<string> {
  const data = `${payload}.${expiresAt}`;
  const signature = await crypto.subtle.sign("HMAC", await getSigningKey(), encoder.encode(data));
  return `${data}.${encodeBase64Url(new Uint8Array(signature))}`;
}

async function verify(token: string): Promise<string | null> {
  const lastDot = token.lastIndexOf(".");
  if (lastDot === -1) return null;

  const signedData = token.slice(0, lastDot);
  const signatureText = token.slice(lastDot + 1);
  const payloadSeparator = signedData.lastIndexOf(".");
  if (payloadSeparator === -1) return null;

  const userId = signedData.slice(0, payloadSeparator);
  const expiresAtText = signedData.slice(payloadSeparator + 1);
  const expiresAt = Number(expiresAtText);
  if (!userId || !Number.isSafeInteger(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000)) {
    return null;
  }

  try {
    const valid = await crypto.subtle.verify(
      "HMAC",
      await getSigningKey(),
      decodeBase64Url(signatureText),
      encoder.encode(signedData),
    );
    return valid ? userId : null;
  } catch {
    return null;
  }
}

export async function createSession(userId: string): Promise<void> {
  const jar = await cookies();
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
  const token = await sign(userId, expiresAt);
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
}

export async function getSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const userId = await verify(token);
  if (!userId) return null;

  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) return null;

  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

export async function createGuestSession() {
  const [guest] = await db
    .insert(users)
    .values({
      name: "Guest",
      role: "guest",
    })
    .returning();

  await createSession(guest.id);
  return { id: guest.id, email: guest.email, name: guest.name, role: guest.role };
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}
