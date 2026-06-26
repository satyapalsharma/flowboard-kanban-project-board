import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import CommitChart from '@/components/team/CommitChart';
import StatsCards from '@/components/team/StatsCards';
import RecentCommits from '@/components/team/RecentCommits';
import type { MemberApiError, MemberApiResponse, MemberProfile } from '@/types/member';

interface PageProps {
  params: Promise<{ memberId: string }>;
}

async function fetchMember(memberId: string): Promise<MemberProfile | null> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const res = await fetch(`${baseUrl}/api/members/${memberId}`, {
    cache: 'no-store',
  });

  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error(`Failed to load member: ${res.status}`);
  }

  const data = (await res.json()) as MemberApiResponse | MemberApiError;
  if ('error' in data) {
    throw new Error(data.error);
  }

  return data.member;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { memberId } = await params;
  const member = await fetchMember(memberId);
  if (!member) return { title: 'Member Not Found' };
  return { title: `${member.name} — Team Member` };
}

export default async function TeamMemberPage({ params }: PageProps) {
  const { memberId } = await params;
  const member = await fetchMember(memberId);

  if (!member) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-2xl font-bold text-white shadow-md">
            {getInitials(member.name)}
          </div>
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              {member.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500">{member.email}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                {member.role}
              </span>
              {member.teams.map((team) => (
                <span
                  key={team.id}
                  className="rounded-full bg-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
                >
                  {team.name}
                </span>
              ))}
            </div>
          </div>
        </header>

        {/* Stats cards */}
        <section className="mt-10">
          <StatsCards stats={member.stats} />
        </section>

        {/* Commit chart */}
        <section className="mt-10 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              Commits Over Time
            </h2>
            <span className="text-xs text-slate-400">Last 12 weeks</span>
          </div>
          <div className="h-72">
            <CommitChart data={member.stats.weeklyCommits} />
          </div>
        </section>

        {/* Recent commits */}
        <section className="mt-10 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-2 text-lg font-semibold text-slate-900">
            Recent Commits
          </h2>
          <RecentCommits commits={member.recentCommits} />
        </section>
      </div>
    </main>
  );
}
