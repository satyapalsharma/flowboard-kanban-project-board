import type { CommitStats } from '@/types/member';

interface StatsCardsProps {
  stats: CommitStats;
}

interface StatCard {
  label: string;
  value: string | number;
  hint?: string;
}

export default function StatsCards({ stats }: StatsCardsProps) {
  const cards: StatCard[] = [
    { label: 'Total Commits', value: stats.totalCommits },
    { label: 'Current Streak', value: `${stats.currentStreak} day${stats.currentStreak === 1 ? '' : 's'}` },
    { label: 'Longest Streak', value: `${stats.longestStreak} day${stats.longestStreak === 1 ? '' : 's'}` },
    { label: 'Commits / Week', value: stats.commitsPerWeek },
    { label: 'Last 7 Days', value: stats.commitsLast7Days },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <p className="text-sm font-medium text-slate-500">{card.label}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{card.value}</p>
          {card.hint ? (
            <p className="mt-1 text-xs text-slate-400">{card.hint}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
