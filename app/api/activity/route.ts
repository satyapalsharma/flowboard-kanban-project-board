import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export interface ActivityEvent {
  type: "commit";
  message: string;
  author: string;
  date: string;
  repo: string;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const searchParams = request.nextUrl.searchParams;
    const teamId = searchParams.get("teamId");

    if (!teamId) {
      return NextResponse.json({ error: "teamId is required" }, { status: 400 });
    }

    const membership = await prisma.membership.findFirst({
      where: { teamId, userId: user.id },
      select: { id: true },
    });

    if (!membership) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const repositories = await prisma.repository.findMany({
      where: { teamId },
      select: { id: true, name: true },
    });
    const repoIds = repositories.map((r) => r.id);

    const events: ActivityEvent[] = [];

    if (repoIds.length > 0) {
      const commits = await prisma.commitRecord.findMany({
        where: { repositoryId: { in: repoIds } },
        orderBy: { committedAt: "desc" },
        take: 30,
      });

      const repoMap = new Map(repositories.map((r) => [r.id, r.name]));

      for (const commit of commits) {
        events.push({
          type: "commit",
          message: commit.message,
          author: commit.authorName,
          date: commit.committedAt.toISOString(),
          repo: repoMap.get(commit.repositoryId) ?? "unknown",
        });
      }
    }

    return NextResponse.json({ events });
  } catch (error) {
    console.error("Failed to load activity feed:", error);
    return NextResponse.json({ error: "Failed to load activity" }, { status: 500 });
  }
}
