import { prisma } from "@/lib/prisma";

/**
 * Metrics computed for a single team based on completed work items in past
 * (completed) sprints.
 */
export interface TeamVelocityMetrics {
  teamId: string;
  teamName: string;
  averageVelocity: number;
  throughput: number;
}

/** Interval used to bound an aggregation window in a Prisma query. */
export interface DateTimeRange {
  gte?: Date;
  lte?: Date;
}

/**
 * Fetch the completed sprints for a team, optionally restricted to a window.
 */
export async function getCompletedSprints(
  teamId: string,
  range?: DateTimeRange
): Promise<Array<{ id: string; endDate: Date }>> {
  const sprints = await prisma.sprint.findMany({
    where: {
      teamId,
      status: "COMPLETED",
      ...(range?.gte || range?.lte
        ? {
            endDate: {
              ...(range.gte ? { gte: range.gte } : {}),
              ...(range.lte ? { lte: range.lte } : {}),
            },
          }
        : {}),
    },
    select: { id: true, endDate: true },
    orderBy: { endDate: "desc" },
  });

  return sprints;
}

/**
 * Compute velocity and throughput for a team using completed work items from
 * its completed sprints.
 *
 * - averageVelocity = total story points delivered / number of sprints
 * - throughput     = total completed items / number of sprints
 *
 * Teams with no completed sprints or no completed work items return zeroed
 * metrics rather than dividing by zero.
 */
export async function computeTeamVelocity(
  teamId: string,
  teamName: string,
  sprintIds?: string[]
): Promise<TeamVelocityMetrics> {
  const sprints = await getCompletedSprints(teamId);
  const sprintCount = sprints.length;

  const ids = sprintIds && sprintIds.length > 0 ? sprintIds : sprints.map((s) => s.id);

  const aggregate =
    ids.length > 0
      ? await prisma.workItem.aggregate({
          _sum: { points: true },
          _count: { _all: true },
          where: {
            teamId,
            status: "DONE",
            completedAt: { not: null },
            sprintId: { in: ids },
          },
        })
      : null;

  const totalPoints = aggregate?._sum.points ?? 0;
  const completedItems = aggregate?._count._all ?? 0;

  return {
    teamId,
    teamName,
    averageVelocity: sprintCount > 0 ? round2(totalPoints / sprintCount) : 0,
    throughput: sprintCount > 0 ? round2(completedItems / sprintCount) : 0,
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
