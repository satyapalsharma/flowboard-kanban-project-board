import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { resolveCurrentUserId } from "@/lib/current-user";
import { toAppError, NotFoundError, ForbiddenError } from "@/lib/errors";
import type { TeamDetail } from "@/types/team-management";

const updateTeamSchema = z.object({
  name: z.string().trim().min(1, "Team name is required").max(100),
});

/** Resolve the caller's role within a team, or null if not a member. */
async function getMembership(teamId: string, userId: string) {
  return prisma.membership.findUnique({
    where: { teamId_userId: { teamId, userId } },
  });
}

/** GET /api/teams/[id] — get team details with members. */
export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const userId = await resolveCurrentUserId(req);
    const { id } = params;

    const team = await prisma.team.findUnique({
      where: { id },
      include: {
        memberships: {
          include: { user: true },
          orderBy: { joinedAt: "asc" },
        },
      },
    });
    if (!team) {
      throw new NotFoundError("Team not found");
    }

    const membership = await getMembership(id, userId);
    if (!membership) {
      throw new ForbiddenError("You are not a member of this team");
    }

    const detail: TeamDetail = {
      id: team.id,
      name: team.name,
      createdAt: team.createdAt.toISOString(),
      members: team.memberships.map((m) => ({
        id: m.id,
        teamId: m.teamId,
        userId: m.userId,
        role: m.role,
        joinedAt: m.joinedAt.toISOString(),
        user: {
          id: m.user.id,
          email: m.user.email,
          name: m.user.name,
        },
      })),
    };
    return NextResponse.json({ team: detail });
  } catch (error) {
    return NextResponse.json(
      { error: toAppError(error).message },
      { status: toAppError(error).statusCode },
    );
  }
}

/** PATCH /api/teams/[id] — update team name (admin only). */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const userId = await resolveCurrentUserId(req);
    const { id } = params;

    const membership = await getMembership(id, userId);
    if (!membership) {
      throw new NotFoundError("Team not found");
    }
    if (membership.role !== "ADMIN") {
      throw new ForbiddenError("Only admins can update the team");
    }

    const body = await req.json().catch(() => ({}));
    const parsed = updateTeamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const team = await prisma.team.update({
      where: { id },
      data: { name: parsed.data.name },
    });

    return NextResponse.json({
      team: {
        id: team.id,
        name: team.name,
        createdAt: team.createdAt.toISOString(),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: toAppError(error).message },
      { status: toAppError(error).statusCode },
    );
  }
}

/** DELETE /api/teams/[id] — delete team (admin only). */
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const userId = await resolveCurrentUserId(req);
    const { id } = params;

    const membership = await getMembership(id, userId);
    if (!membership) {
      throw new NotFoundError("Team not found");
    }
    if (membership.role !== "ADMIN") {
      throw new ForbiddenError("Only admins can delete the team");
    }

    await prisma.team.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: toAppError(error).message },
      { status: toAppError(error).statusCode },
    );
  }
}
