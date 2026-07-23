import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeCommitStats } from "@/lib/members/stats";
import type { MemberProfile } from "@/lib/members/types";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: { id: string };
};

export async function GET(request: NextRequest, context: RouteContext) {
  const { id } = context.params;

  const member = await prisma.member.findUnique({
    where: { id },
    include: {
      memberships: {
        include: { team: true },
      },
    },
  });

  if (!member) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 });
  }

  const commits = await prisma.commitRecord.findMany({
    where: { authorEmail: member.email },
    orderBy: { committedAt: "desc" },
  });

  const { stats, commitsPerWeek, recentActivity } = computeCommitStats(commits);

  const profile: MemberProfile = {
    id: member.id,
    name: member.name,
    email: member.email,
    role: member.role,
    avatarUrl: member.avatarUrl,
    teams: member.memberships.map((m) => ({ id: m.team.id, name: m.team.name })),
    stats,
    commitsPerWeek,
    recentActivity,
  };

  return NextResponse.json(profile);
}
