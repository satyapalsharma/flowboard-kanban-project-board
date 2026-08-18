import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api";
import { BadRequestError } from "@/lib/errors";
import { computeTeamVelocity } from "../../../../lib/velocity";

export const dynamic = "force-dynamic";

/**
 * GET /api/teams/comparison?teamIds=1,2,3
 *
 * Returns velocity metrics (average velocity and throughput) for each of the
 * requested teams, computed from completed work items in past (completed)
 * sprints.
 *
 * Response shape:
 *   { teams: [{ teamId, teamName, averageVelocity, throughput }] }
 *
 * Empty or invalid team IDs are handled gracefully: invalid entries are
 * ignored, and a request with no valid team IDs returns an empty team list.
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse> {
  try {
    const searchParams = request.nextUrl.searchParams;
    const raw = searchParams.get("teamIds") ?? "";

    const teamIds = raw
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id.length > 0);

    if (teamIds.length === 0) {
      throw new BadRequestError(
        "Missing required query parameter: teamIds (comma-separated)"
      );
    }

    // Fetch the teams that actually exist so we only compute metrics for
    // valid IDs and can surface their names.
    const teams = await prisma.team.findMany({
      where: { id: { in: teamIds } },
      select: { id: true, name: true },
    });

    const metrics = await Promise.all(
      teams.map((team) => computeTeamVelocity(team.id, team.name))
    );

    return NextResponse.json({ teams: metrics });
  } catch (error) {
    return handleApiError(error);
  }
}
