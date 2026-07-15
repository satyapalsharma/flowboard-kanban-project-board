import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { hash, compare } from "bcryptjs";
import { headers } from "next/headers";
import { db } from "./db";
import { UnauthorizedError } from "./errors";
import type { User } from "@/types/team";

export const SESSION_COOKIE = "session";

const AUTH_SECRET =
  process.env.AUTH_SECRET ?? "dev-only-insecure-secret-change-me";
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

/** The user id attached to requests by the middleware after JWT verification. */
export const USER_HEADER = "x-user-id";

/**
 * Hash a plaintext password using bcrypt.
 */
export async function hashPassword(password: string): Promise<string> {
  return hash(password, 12);
}

/**
 * Verify a plaintext password against a bcrypt hash.
 */
export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return compare(password, passwordHash);
}

/** Shape of the JWT payload embedded in the token. */
export interface JwtPayload {
  sub: string;
  email: string;
  role: "ADMIN" | "MEMBER";
  iat: number;
  exp: number;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

function base64UrlDecode(input: string): Buffer {
  return Buffer.from(input, "base64url");
}

function sign(data: string): string {
  return createHmac("sha256", AUTH_SECRET).update(data).digest("base64url");
}

/**
 * Sign a JWT-like token for the given user.
 */
export function signToken(user: {
  id: string;
  email: string;
  role: "ADMIN" | "MEMBER";
}): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  };
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(`${header}.${body}`);
  return `${header}.${body}.${signature}`;
}

/**
 * Verify a JWT token and return its payload, or null when invalid/expired.
 */
export function verifyToken(token: string): JwtPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }
  const [header, body, signature] = parts;
  const expected = sign(`${header}.${body}`);
  const actualBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);
  if (
    actualBuf.length !== expectedBuf.length ||
    !timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return null;
  }

  let payload: JwtPayload;
  try {
    payload = JSON.parse(base64UrlDecode(body).toString("utf8")) as JwtPayload;
  } catch {
    return null;
  }

  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== "number" || payload.exp < now) {
    return null;
  }
  if (typeof payload.sub !== "string" || payload.sub.length === 0) {
    return null;
  }
  return payload;
}

/** Extract the bearer token from an Authorization header value. */
export function extractBearerToken(authorization: string | null): string | null {
  if (!authorization) {
    return null;
  }
  const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
  return match ? match[1] : null;
}

/**
 * Resolve the current user from the incoming request by reading the
 * Authorization header (set by the middleware after JWT verification).
 * Returns null when no valid identity is present.
 */
export async function getSessionUser(
  request: Request
): Promise<User | null> {
  const token = extractBearerToken(request.headers.get("authorization"));
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return null;
  }
  return db.user.findUnique({ where: { id: payload.sub } });
}

/**
 * Resolve the current user id from the Authorization header without a DB hit,
 * falling back to the header injected by the middleware.
 */
export async function readSessionUserId(): Promise<string | null> {
  const headerStore = await headers();
  const auth = headerStore.get("authorization");
  const token = extractBearerToken(auth);
  const payload = token ? verifyToken(token) : null;
  if (payload) {
    return payload.sub;
  }
  const injected = headerStore.get(USER_HEADER);
  return injected && injected.trim().length > 0 ? injected.trim() : null;
}

/** Fetch the current user, or null when unauthenticated. */
export async function getCurrentUser(): Promise<User | null> {
  const userId = await readSessionUserId();
  if (!userId) {
    return null;
  }
  return db.user.findUnique({ where: { id: userId } });
}

/** Fetch the current user, throwing when unauthenticated. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new UnauthorizedError("Authentication required");
  }
  return user;
}

/** Generate a random opaque token (used for CSRF / OAuth state). */
export function newToken(bytes = 32): string {
  return randomBytes(bytes).toString("hex");
}
