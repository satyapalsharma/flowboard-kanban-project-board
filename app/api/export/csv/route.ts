import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveCurrentUserId } from "@/lib/current-user";

export const dynamic = "force-dynamic";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function startOfUtcWeek(date: Date): Date {
  const day = startOfUtcDay(date);
  const monday = new Date(day.getTime());
  monday.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return monday;
}

/** Escape a value for RFC 4180 CSV output. */
function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(headers: string[], rows: (string | number | null)[][]): string {
  const lines = [headers, ...rows].map((row) =>
    row.map((cell) => csvCell(cell)).join(","),
  );
  // Prepend a UTF-8 BOM so Excel renders the header correctly.
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}

export interface ExportRow {
  teamId: string;
  teamName: string;
  memberName: string;
  memberEmail: string;
  totalCommits: number;
  commitsPerWeek: number;
  activeWeeks: number;
  currentStreak: number;
  longestStreak: number;
  commitsLast7Days: number;
  lastActive: string;
}

type CommitDate = { date: Date };

/** Group commits by author email and derive per-member velocity metrics. */
function buildRows(
  teamId: string,
  teamName: string,
  accountNames: Map<string, string>,
  commits: { authorEmail: string | null; committedAt: Date }[],
): ExportRow[] {
  const grouped = new Map<string, CommitDate[]>();

  for (const commit of commits) {
    const key = commit.authorEmail?.trim().toLowerCase() || "unknown";
    const entry = grouped.get(key);
    const record = { date: commit.committedAt };
    if (entry) entry.push(record);
    else grouped.set(key, [record]);
  }

  const today = startOfUtcDay(new Date());
  const rows: ExportRow[] = [];

  Array.from(grouped.entries()).forEach(([email, memberCommits]) => {
    const name = accountNames.get(email) ?? "Unknown";
    const dates: Date[] = memberCommits.map((c) => new Date(c.date));
    const totalCommits = dates.length;

    const weekMap = new Map<string, number>();
    const daySet = new Set<string>();

    dates.forEach((d) => {
      const weekKey = startOfUtcWeek(d).toISOString().slice(0, 10);
      weekMap.set(weekKey, (weekMap.get(weekKey) ?? 0) + 1);
      daySet.add(startOfUtcDay(d).toISOString());
    });

    const activeWeeks = weekMap.size;
    const commitsPerWeek =
      activeWeeks > 0 ? Math.round((totalCommits / activeWeeks) * 10) / 10 : 0;

    const sortedDays = Array.from(daySet).sort();
    let longestStreak = 0;
    let running = 0;
    let prev: string | null = null;

    sortedDays.forEach((key) => {
      if (prev && new Date(key).getTime() - new Date(prev).getTime() === MS_PER_DAY) {
        running += 1;
      } else {
        running = 1;
      }
      longestStreak = Math.max(longestStreak, running);
      prev = key;
    });

    let currentStreak = 0;
    if (sortedDays.length > 0) {
      const lastKey = sortedDays[sortedDays.length - 1];
      const diffDays = Math.round(
        (today.getTime() - new Date(lastKey).getTime()) / MS_PER_DAY,
      );
      if (diffDays <= 1) {
        currentStreak = 1;
        const cursor = new Date(lastKey);
        while (daySet.has(startOfUtcDay(cursor).toISOString())) {
          cursor.setUTCDate(cursor.getUTCDate() - 1);
        }
        const trailing = Math.round(
          (today.getTime() - new Date(lastKey).getTime()) / MS_PER_DAY,
        );
        currentStreak = Math.min(trailing + 1, sortedDays.length);
      }
    }

    const lastSevenAgo = new Date(today.getTime() - 6 * MS_PER_DAY);
    const commitsLast7Days = dates.filter((d) => d >= lastSevenAgo).length;

    const lastActive = sortedDays.length > 0 ? sortedDays[sortedDays.length - 1] : "";

    rows.push({
      teamId,
      teamName,
      memberName: name,
      memberEmail: email,
      totalCommits,
      commitsPerWeek,
      activeWeeks,
      currentStreak,
      longestStreak,
      commitsLast7Days,
      lastActive,
    });
  });

  return rows;
}

/**
 * GET /api/export/csv?teamId=<id>
 *
 * Queries the current user's teams (optionally scoped to a single team) and
 * exports per-member velocity data as a downloadable CSV attachment.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const userId = await resolveCurrentUserId(request);
    const searchParams = request.nextUrl.searchParams;
    const requestedTeamId = searchParams.get("teamId");

    const memberships = await prisma.membership.findMany({
      where: requestedTeamId ? { userId, teamId: requestedTeamId } : { userId },
      include: { team: true },
      orderBy: { joinedAt: "desc" },
    });

    const teams = memberships.map((m) => ({ id: m.team.id, name: m.team.name }));

    const rows: ExportRow[] = [];

    for (const team of teams) {
      const accounts = await prisma.membership.findMany({
        where: { teamId: team.id },
        include: { user: true },
      });
      const accountNames = new Map(
        accounts.map((a) => [a.user.email, a.user.name]),
      );

      const repositories = await prisma.repository.findMany({
        where: { teamId: team.id },
        select: { id: true },
      });
      const repoIds = repositories.map((r) => r.id);

      if (repoIds.length === 0) continue;

      const commits = await prisma.commitRecord.findMany({
        where: { repositoryId: { in: repoIds } },
        select: {
          authorEmail: true,
          committedAt: true,
        },
      });

      rows.push(...buildRows(team.id, team.name, accountNames, commits));
    }

    const headers = [
      "Team ID",
      "Team Name",
      "Member Name",
      "Member Email",
      "Total Commits",
      "Avg Commits / Week",
      "Active Weeks",
      "Current Streak",
      "Longest Streak",
      "Commits (Last 7 Days)",
      "Last Active",
    ];

    const csvBody = toCsv(
      headers,
      rows.map((r) => [
        r.teamId,
        r.teamName,
        r.memberName,
        r.memberEmail,
        r.totalCommits,
        r.commitsPerWeek,
        r.activeWeeks,
        r.currentStreak,
        r.longestStreak,
        r.commitsLast7Days,
        r.lastActive,
      ]),
    );

    const filename =
      requestedTeamId && requestedTeamId.trim().length > 0
        ? `team-${requestedTeamId}-velocity.csv`
        : "team-velocity-export.csv";

    return new NextResponse(csvBody, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Failed to export CSV:", error);
    return NextResponse.json(
      { error: "Failed to export CSV" },
      { status: 500 },
    );
  }
}