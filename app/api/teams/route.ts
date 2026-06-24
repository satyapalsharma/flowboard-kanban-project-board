import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { resolveCurrentUserId } from "@/lib/current-user";
import { toAppError } from "@/lib/errors";
import type { Team } from "@/types/team-management";

const createTeamSchema = z.object({
  name: z.string().trim().min(1, "Team name is required").max(100),
});

/** GET /api/teams — list teams for the current user. */
export async function GET(req: Request) {
  try {
    const userId = await resolveCurrentUserId(req);
    const memberships = await prisma.membership.findMany({
      where: { userId },
      include: { team: true },
      orderBy: { joinedAt: "desc" },
    });
    const teams: Team[] = memberships.map((m) => ({
      id: m.team.id,
      name: m.team.name,
      createdAt: m.team.createdAt.toISOString(),
    }));
    return NextResponse.json({ teams });
  } catch (error) {
    return NextResponse.json(
      { error: toAppError(error).message },
      { status: toAppError(error).statusCode },
    );
  }
}

/** POST /api/teams — create a team; the creator becomes an admin. */
export async function POST(req: Request) {
  try {
    const userId = await resolveCurrentUserId(req);
    const body = await req.json().catch(() => ({}));
    const parsed = createTeamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const team = await prisma.team.create({
      data: {
        name: parsed.data.name,
        memberships: {
          create: {
            userId,
            role: "ADMIN",
          },
        },
      },
      include: { memberships: true },
    });

    return NextResponse.json(
      {
        team: {
          id: team.id,
          name: team.name,
          createdAt: team.createdAt.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      { error: toAppError(error).message },
      { status: toAppError(error).statusCode },
    );
  }
}
