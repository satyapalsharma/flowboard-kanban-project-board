import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { computeCommitStats } from '@/lib/member-stats';
import type { MemberProfile } from '@/types/member';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    const member = await prisma.member.findUnique({
      where: { id },
      include: {
        teams: true,
      },
    });

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    const commits = await prisma.commitRecord.findMany({
      where: { authorEmail: member.email },
      orderBy: { committedAt: 'desc' },
      take: 50,
    });

    const stats = computeCommitStats(commits);

    const profile: MemberProfile = {
      id: member.id,
      name: member.name,
      email: member.email,
      role: member.role,
      teams: member.teams.map((t) => ({ id: t.id, name: t.name })),
      stats,
      recentCommits: commits.map((c) => ({
        id: c.id,
        authorEmail: c.authorEmail,
        message: c.message,
        committedAt: c.committedAt.toISOString(),
        sha: c.sha ?? null,
        repository: c.repository ?? null,
      })),
    };

    return NextResponse.json({ member: profile });
  } catch (error) {
    console.error('Failed to load member profile:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
