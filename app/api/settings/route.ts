import { NextResponse } from "next/server";
import { z } from "zod";
import type { User, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { resolveCurrentUserId } from "@/lib/current-user";
import { toAppError } from "@/lib/errors";

/** Digest email frequency options. */
type DigestFrequency = "DAILY" | "WEEKLY";

/** The current user's digest email preferences. */
interface DigestSettings {
  digestFrequency: DigestFrequency;
  digestIncludePRs: boolean;
  digestIncludeCommits: boolean;
}

/**
 * A User as persisted by Prisma, extended with the digest preferences that are
 * stored on the User record.
 */
type DigestUser = User & DigestSettings;

const frequencySchema = z.enum(["DAILY", "WEEKLY"]);

const updateSettingsSchema = z
  .object({
    digestFrequency: frequencySchema.optional(),
    digestIncludePRs: z.boolean().optional(),
    digestIncludeCommits: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one preference must be provided",
  });

function toSettings(user: DigestUser): DigestSettings {
  return {
    digestFrequency: user.digestFrequency,
    digestIncludePRs: user.digestIncludePRs,
    digestIncludeCommits: user.digestIncludeCommits,
  };
}

/** GET /api/settings — return the current user's digest email preferences. */
export async function GET(req: Request) {
  try {
    const userId = await resolveCurrentUserId(req);
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });
    return NextResponse.json({ settings: toSettings(user as DigestUser) });
  } catch (error) {
    return NextResponse.json(
      { error: toAppError(error).message },
      { status: toAppError(error).statusCode },
    );
  }
}

/** PATCH /api/settings — update the current user's digest email preferences. */
export async function PATCH(req: Request) {
  try {
    const userId = await resolveCurrentUserId(req);
    const body = await req.json().catch(() => ({}));
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: parsed.data as unknown as Prisma.UserUpdateInput,
    });

    return NextResponse.json({ settings: toSettings(user as DigestUser) });
  } catch (error) {
    return NextResponse.json(
      { error: toAppError(error).message },
      { status: toAppError(error).statusCode },
    );
  }
}