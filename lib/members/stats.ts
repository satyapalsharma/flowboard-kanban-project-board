import type { CommitRecord } from "@prisma/client";
import type { CommitStats, RecentCommit, WeekPoint } from "./types";

export interface CommitStatsResult {
  stats: CommitStats;
  commitsPerWeek: WeekPoint[];
  recentActivity: RecentCommit[];
}

function toDayKey(date: Date): string {
  return new Date(date).toISOString().slice(0, 10);
}

function getWeekKey(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday as start of week
  const monday = new Date(d);
  monday.setDate(diff);
  return monday.toISOString().slice(0, 10);
}

function daysBetween(aKey: string, bKey: string): number {
  const a = new Date(aKey + "T00:00:00Z").getTime();
  const b = new Date(bKey + "T00:00:00Z").getTime();
  return Math.round((b - a) / 86400000);
}

function computeStreaks(activeDays: string[]) {
  if (activeDays.length === 0) return { currentStreak: 0, longestStreak: 0 };

  const daySet = new Set(activeDays);
  const todayKey = toDayKey(new Date());
  const lastKey = activeDays[activeDays.length - 1];

  let currentStreak = 0;
  // A streak is only active if the last commit day is today or yesterday.
  if (daysBetween(lastKey, todayKey) <= 1) {
    let streak = 0;
    const cursor = new Date(lastKey + "T00:00:00Z");
    while (daySet.has(toDayKey(cursor))) {
      streak++;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    currentStreak = streak;
  }

  let longestStreak = 0;
  let run = 0;
  let prevKey: string | null = null;
  for (const key of activeDays) {
    if (prevKey && daysBetween(prevKey, key) === 1) {
      run++;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevKey = key;
  }

  return { currentStreak, longestStreak };
}

export function computeCommitStats(commits: CommitRecord[]): CommitStatsResult {
  const totalCommits = commits.length;

  const weekMap = new Map<string, number>();
  const dayMap = new Map<string, number>();

  for (const c of commits) {
    const date = new Date(c.committedAt);
    const weekKey = getWeekKey(date);
    weekMap.set(weekKey, (weekMap.get(weekKey) ?? 0) + 1);
    const dayKey = toDayKey(date);
    dayMap.set(dayKey, (dayMap.get(dayKey) ?? 0) + 1);
  }

  const commitsPerWeek = weekMap.size > 0 ? totalCommits / weekMap.size : 0;

  const activeDays = Array.from(dayMap.keys()).sort();
  const { currentStreak, longestStreak } = computeStreaks(activeDays);

  const commitsPerWeekArr: WeekPoint[] = Array.from(weekMap.entries())
    .map(([week, count]) => ({ week, commits: count }))
    .sort((a, b) => a.week.localeCompare(b.week));

  const recentActivity: RecentCommit[] = [...commits]
    .sort((a, b) => new Date(b.committedAt).getTime() - new Date(a.committedAt).getTime())
    .slice(0, 10)
    .map((c) => ({
      id: c.id,
      message: c.message,
      sha: c.sha,
      repo: c.repo,
      authorEmail: c.authorEmail,
      date: new Date(c.committedAt).toISOString(),
    }));

  return {
    stats: {
      totalCommits,
      commitsPerWeek: Math.round(commitsPerWeek * 10) / 10,
      currentStreak,
      longestStreak,
      activeDays: activeDays.length,
      lastActive: activeDays.length ? activeDays[activeDays.length - 1] : null,
    },
    commitsPerWeek: commitsPerWeekArr,
    recentActivity,
  };
}
