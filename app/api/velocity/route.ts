import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/src/lib/api";
import { BadRequestError } from "@/src/lib/errors";

export const dynamic = "force-dynamic";

/** Number of milliseconds in one day. */
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Starts a Date at 00:00:00.000 UTC.
 */
function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate()
    )
  );
}

interface VelocityPoint {
  date: string;
  commits: number;
}

/**
 * GET /api/velocity?since=<ISO>&until=<ISO>
 *
 * Returns team velocity bucketed into one-week intervals over the given
 * range. Buckets are keyed by the Monday of the containing week so the
 * chart plots 4 points for the last 4 weeks (sprints).
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse> {
  try {
    const searchParams = request.nextUrl.searchParams;

    const sinceRaw = searchParams.get("since");
    const untilRaw = searchParams.get("until");

    if (!sinceRaw || !untilRaw) {
      throw new BadRequestError(
        "Missing required query parameters: since, until"
      );
    }

    const since = new Date(sinceRaw);
    const until = new Date(untilRaw);

    if (Number.isNaN(since.getTime()) || Number.isNaN(until.getTime())) {
      throw new BadRequestError("since and until must be valid ISO dates");
    }

    if (until < since) {
      throw new BadRequestError("until must be after since");
    }

    const commits = await prisma.commitRecord.findMany({
      where: {
        committedAt: {
          gte: since,
          lte: until,
        },
      },
      select: {
        committedAt: true,
      },
    });

    // Bucket commits by the Monday (start of week) of their commit date.
    const buckets = new Map<string, number>();

    for (const commit of commits) {
      const day = startOfUtcDay(commit.committedAt);
      // getUTCDay(): 0=Sun..6=Sat. Shift so Monday becomes the bucket start.
      const monday = new Date(day.getTime());
      monday.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
      const key = monday.toISOString().slice(0, 10);
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }

    // Sort buckets chronologically and map to the expected payload shape.
    const points: VelocityPoint[] = Array.from(buckets.entries())
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([date, commitsCount]) => ({ date, commits: commitsCount }));

    return NextResponse.json({
      from: since.toISOString(),
      to: until.toISOString(),
      totalCommits: commits.length,
      points,
    });
  } catch (error) {
    return handleApiError(error);
  }
}