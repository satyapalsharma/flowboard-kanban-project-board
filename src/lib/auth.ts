import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import { UnauthorizedError } from "./errors";
import type { User } from "@/src/types/team";

export const SESSION_COOKIE = "session";

const SESSION_SECRET =
  process.env.SESSION_SECRET ?? "dev-session-secret-change-me";

export function createSessionToken(userId: string): string {
  const signature = createHmac("sha256", SESSION_SECRET)
    .update(userId)
    .digest("hex");
  return `${userId}.${signature}`;
}

function verifySessionToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }
  const [userId, signature] = parts;
  const expected = createHmac("sha256", SESSION_SECRET)
    .update(userId)
    .digest("hex");
  const actualBuf = Buffer.from(
    signature.length % 2 === 0 ? signature : `0${signature}`,
    "hex"
  );
  const expectedBuf = Buffer.from(expected, "hex");
  if (
    actualBuf.length !== expectedBuf.length ||
    !timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return null;
  }
  return userId;
}

export async function readSessionUserId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }
  return verifySessionToken(token);
}

export async function getCurrentUser(): Promise<User | null> {
  const userId = await readSessionUserId();
  if (!userId) {
    return null;
  }
  return db.user.findUnique({ where: { id: userId } });
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new UnauthorizedError("Authentication required");
  }
  return user;
}
