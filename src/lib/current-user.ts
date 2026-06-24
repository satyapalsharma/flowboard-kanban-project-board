/**
 * Placeholder authentication/session resolution.
 *
 * There is no real auth provider wired up yet, so the current user is derived
 * from the `x-user-id` request header when present, otherwise falling back to a
 * well-known demo user. The demo user is upserted on demand.
 */
import { prisma } from "./db";

/** The user used when no authenticated identity is supplied. */
export const DEMO_USER_ID = "demo-user";

export async function ensureUser(userId: string, email: string): Promise<string> {
  await prisma.user.upsert({
    where: { id: userId },
    update: { email },
    create: { id: userId, email },
  });
  return userId;
}

/**
 * Resolve the current user id from an API request, creating the demo user on
 * first use. Returns the resolved user id.
 */
export async function resolveCurrentUserId(req: Request): Promise<string> {
  const headerId = req.headers.get("x-user-id");
  const userId = headerId && headerId.trim().length > 0 ? headerId.trim() : DEMO_USER_ID;
  await ensureUser(userId, `${userId}@devsync.local`);
  return userId;
}
