import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { resolveCurrentUserId } from "@/lib/current-user";
import { toAppError } from "@/lib/errors";
import type {
  DigestFrequency,
  DigestSettings,
} from "@/types/digest-settings";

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

function toSettings(user: {
  digestFrequency: DigestFrequency;
  digestIncludePRs: boolean;
  digestIncludeCommits: boolean;
}): DigestSettings {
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
    return NextResponse.json({ settings: toSettings(user) });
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
      data: parsed.data,
    });

    return NextResponse.json({ settings: toSettings(user) });
  } catch (error) {
    return NextResponse.json(
      { error: toAppError(error).message },
      { status: toAppError(error).statusCode },
    );
  }
}
