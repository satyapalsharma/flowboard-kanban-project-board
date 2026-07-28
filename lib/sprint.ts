import { prisma } from "@/lib/prisma";

/**
 * Status value that marks a work item as fully completed.
 */
export const DONE_STATUS = "done";

/** Number of milliseconds in one day. */
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Starts a Date at 00:00:00.000 UTC.
 */
export function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

/**
 * Ends a Date at 23:59:59.999 UTC.
 */
export function endOfUtcDay(date: Date): Date {
  return new Date(startOfUtcDay(date).getTime() + MS_PER_DAY - 1);
}

/**
 * Shape of the sprint progress payload returned by the API.
 */
export interface SprintProgress {
  total: number;
  completed: number;
  remaining: number;
  percentComplete: number;
}

/**
 * Determine the current sprint's progress by querying work items whose
 * [sprintStartDate, sprintEndDate] window contains today's date.
 *
 * Returns aggregate counts plus the percentage of items completed. When no
 * items are in the current sprint, percentComplete is 0 to avoid a divide by
 * zero.
 */
export async function getCurrentSprintProgress(): Promise<SprintProgress> {
  const now = new Date();
  const sprintStart = startOfUtcDay(now);
  const sprintEnd = endOfUtcDay(now);

  const items = await prisma.workItem.findMany({
    where: {
      sprintStartDate: { lte: sprintEnd },
      sprintEndDate: { gte: sprintStart },
    },
    select: { status: true },
  });

  const total = items.length;
  const completed = items.filter((item) => item.status === DONE_STATUS).length;
  const remaining = total - completed;
  const percentComplete = total === 0 ? 0 : Math.round((completed / total) * 100);

  return { total, completed, remaining, percentComplete };
}
