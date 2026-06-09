import type { CommitRecord } from '@/types/member';

interface RecentCommitsProps {
  commits: CommitRecord[];
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function shortSha(sha?: string | null): string {
  if (!sha) return '';
  return sha.slice(0, 7);
}

export default function RecentCommits({ commits }: RecentCommitsProps) {
  if (commits.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">
        No recent commits found.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-slate-100">
      {commits.map((commit) => (
        <li key={commit.id} className="flex items-start gap-4 py-4">
          <div className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-500" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900">
              {commit.message}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              {commit.repository ? (
                <span className="font-mono">{commit.repository}</span>
              ) : null}
              {commit.sha ? (
                <span className="font-mono text-slate-400">
                  {shortSha(commit.sha)}
                </span>
              ) : null}
              <span>{formatDate(commit.committedAt)}</span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
