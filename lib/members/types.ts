export interface TeamBrief {
  id: string;
  name: string;
}

export interface CommitStats {
  totalCommits: number;
  commitsPerWeek: number;
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  lastActive: string | null;
}

export interface WeekPoint {
  week: string;
  commits: number;
}

export interface RecentCommit {
  id: string;
  message: string;
  sha: string;
  repo: string | null;
  authorEmail: string;
  date: string;
}

export interface MemberProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl: string | null;
  teams: TeamBrief[];
  stats: CommitStats;
  commitsPerWeek: WeekPoint[];
  recentActivity: RecentCommit[];
}
