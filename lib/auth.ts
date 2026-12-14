import "server-only";
import { createHash, createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "crew_session";
const SESSION_SECONDS = 60 * 60 * 24 * 180;

let key: Buffer | undefined;

// Signing with a key made from the password means there is no second secret to
// set up, and changing the password ends every session.
function sign(text: string) {
  key ??= scryptSync(process.env.APP_PASSWORD!, "crew-days-session", 32);
  return createHmac("sha256", key).update(text).digest("base64url");
}

function same(a: string, b: string) {
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export function passwordMatches(password: string) {
  return same(password, process.env.APP_PASSWORD!);
}

export async function isLoggedIn() {
  if (!process.env.APP_PASSWORD) return false;
  const [expires, signature] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return Boolean(signature) && same(signature, sign(expires)) && Number(expires) > Date.now();
}

export async function requireLogin() {
  if (!(await isLoggedIn())) redirect("/login");
}

export async function startSession() {
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_SECONDS,
    path: "/",
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}
