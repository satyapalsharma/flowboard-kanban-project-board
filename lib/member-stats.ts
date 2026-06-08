import type { CommitRecord, CommitStats, WeeklyCommit } from '@/types/member';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfWeek(date: Date): Date {
  const d = startOfDay(date);
  const day = d.getDay(); // 0 = Sunday
  const diff = (day + 6) % 7; // shift so Monday is the first day
  d.setDate(d.getDate() - diff);
  return d;
}

/**
 * Compute commit statistics from a list of commit records.
 */
export function computeCommitStats(commits: CommitRecord[]): CommitStats {
  const totalCommits = commits.length;

  const committedAtDates = commits
    .map((c) => new Date(c.committedAt))
    .filter((d) => !Number.isNaN(d.getTime()))
    .sort((a, b) => a.getTime() - b.getTime());

  // ---- Streaks (consecutive days with at least one commit) ----
  const uniqueDays = new Set<string>();
  for (const d of committedAtDates) {
    uniqueDays.add(startOfDay(d).toISOString());
  }
  const sortedDays = Array.from(uniqueDays).sort();

  let currentStreak = 0;
  let longestStreak = 0;
  let running = 0;
  let prev: Date | null = null;

  for (const dayStr of sortedDays) {
    const day = new Date(dayStr);
    if (prev) {
      const gap = Math.round((day.getTime() - prev.getTime()) / MS_PER_DAY);
      if (gap === 1) {
        running += 1;
      } else {
        running = 1;
      }
    } else {
      running = 1;
    }
    longestStreak = Math.max(longestStreak, running);
    prev = day;
  }

  // Current streak: count consecutive days ending today (or yesterday if no commits today).
  const today = startOfDay(new Date());
  const yesterday = new Date(today.getTime() - MS_PER_DAY);
  const daySet = new Set(sortedDays);

  if (daySet.has(today.toISOString())) {
    currentStreak = 1;
    let cursor = new Date(today.getTime() - MS_PER_DAY);
    while (daySet.has(cursor.toISOString())) {
      currentStreak += 1;
      cursor = new Date(cursor.getTime() - MS_PER_DAY);
    }
  } else if (daySet.has(yesterday.toISOString())) {
    currentStreak = 1;
    let cursor = new Date(yesterday.getTime() - MS_PER_DAY);
    while (daySet.has(cursor.toISOString())) {
      currentStreak += 1;
      cursor = new Date(cursor.getTime() - MS_PER_DAY);
    }
  }

  // ---- Commits per week (average over the weeks present) ----
  const weekMap = new Map<string, number>();
  for (const d of committedAtDates) {
    const weekKey = startOfWeek(d).toISOString();
    weekMap.set(weekKey, (weekMap.get(weekKey) ?? 0) + 1);
  }
  const weeks = Array.from(weekMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  const commitsPerWeek = weeks.length > 0 ? totalCommits / weeks.length : 0;

  // ---- Commits in the last 7 days ----
  const sevenDaysAgo = new Date(today.getTime() - 6 * MS_PER_DAY);
  const commitsLast7Days = committedAtDates.filter((d) => d >= sevenDaysAgo).length;

  // ---- Weekly commits series (last 12 weeks, zero-filled) ----
  const weeklyCommits: WeeklyCommit[] = [];
  const now = new Date();
  for (let i = 11; i >= 0; i -= 1) {
    const weekStart = startOfWeek(new Date(now.getTime() - i * 7 * MS_PER_DAY));
    const key = weekStart.toISOString();
    weeklyCommits.push({
      week: weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      count: weekMap.get(key) ?? 0,
    });
  }

  return {
    totalCommits,
    currentStreak,
    longestStreak,
    commitsPerWeek: Math.round(commitsPerWeek * 10) / 10,
    commitsLast7Days,
    weeklyCommits,
  };
}
