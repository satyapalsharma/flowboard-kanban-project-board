import type { Metadata } from "next";
import Link from "next/link";

interface PageProps {
  params: Promise<{ memberId: string }> | { memberId: string };
}

type MemberApiError = { error: string };

interface TeamRef {
  id: string;
  name: string;
}

interface MemberStats {
  totalCommits: number;
  commitsPerWeek: number;
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
}

interface CommitPoint {
  week: string;
  commits: number;
}

interface RecentCommit {
  id: string;
  message: string;
  repo?: string | null;
  sha: string;
  date: string;
}

interface MemberProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: string;
  teams: TeamRef[];
  stats: MemberStats;
  commitsPerWeek: CommitPoint[];
  recentActivity: RecentCommit[];
}

function CommitChart({ data }: { data: CommitPoint[] }) {
  const max = Math.max(...data.map((d) => d.commits), 1);
  return (
    <div className="flex h-48 items-end gap-2">
      {data.map((d) => (
        <div key={d.week} className="flex h-full flex-1 flex-col justify-end gap-1">
          <div
            className="w-full rounded-t bg-indigo-500"
            style={{ height: `${(d.commits / max) * 100}%` }}
            title={`${d.commits} commits`}
          />
          <span className="truncate text-center text-[10px] text-slate-400">{d.week}</span>
        </div>
      ))}
    </div>
  );
}

async function fetchMember(memberId: string): Promise<MemberProfile | null> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const res = await fetch(`${baseUrl}/api/members/${memberId}`, {
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as MemberProfile | MemberApiError;
  if ("error" in data) return null;
  return data;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function shortSha(sha: string): string {
  return sha.slice(0, 7);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { memberId } = await params;
  const member = await fetchMember(memberId);
  if (!member) return { title: "Team Member" };
  return { title: `${member.name} | Team Member` };
}

export default async function TeamMemberPage({ params }: PageProps) {
  const { memberId } = await params;
  const member = await fetchMember(memberId);

  if (!member) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h1 className="text-xl font-semibold text-slate-900">Member not found</h1>
          <p className="mt-2 text-sm text-slate-500">
            We couldn&apos;t find a team member with that id.
          </p>
          <Link
            href="/teams"
            className="mt-6 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Back to teams
          </Link>
        </div>
      </main>
    );
  }

  const stats = [
    { label: "Total commits", value: member.stats.totalCommits.toLocaleString() },
    { label: "Commits / week", value: member.stats.commitsPerWeek.toLocaleString() },
    { label: "Current streak", value: `${member.stats.currentStreak} days` },
    { label: "Longest streak", value: `${member.stats.longestStreak} days` },
    { label: "Active days", value: member.stats.activeDays.toLocaleString() },
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link href="/teams" className="text-sm text-indigo-600 hover:underline">
        ← Back to teams
      </Link>

      <header className="mt-6 flex items-center gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {member.avatarUrl ? (
          <img
            src={member.avatarUrl}
            alt={member.name}
            className="h-20 w-20 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-indigo-600 text-2xl font-semibold text-white">
            {getInitials(member.name)}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{member.name}</h1>
          <p className="text-slate-500">{member.email}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              {member.role}
            </span>
            {member.teams.map((t) => (
              <span
                key={t.id}
                className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700"
              >
                {t.name}
              </span>
            ))}
          </div>
        </div>
      </header>

      <section className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-slate-500">{s.label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{s.value}</p>
          </div>
        ))}
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Commit activity</h2>
        <p className="text-sm text-slate-500">Commits per week over the tracked period</p>
        <div className="mt-4">
          {member.commitsPerWeek.length > 0 ? (
            <CommitChart data={member.commitsPerWeek} />
          ) : (
            <p className="py-12 text-center text-sm text-slate-400">
              No commit activity recorded yet.
            </p>
          )}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Recent commits</h2>
        <ul className="mt-4 divide-y divide-slate-100">
          {member.recentActivity.length === 0 ? (
            <li className="py-6 text-center text-sm text-slate-400">No recent commits.</li>
          ) : (
            member.recentActivity.map((c) => (
              <li key={c.id} className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="whitespace-pre-line break-words font-medium text-slate-800">
                    {c.message}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {c.repo ?? "unknown repo"} · {shortSha(c.sha)}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-slate-500">{formatDate(c.date)}</span>
              </li>
            ))
          )}
        </ul>
      </section>
    </main>
  );
}
