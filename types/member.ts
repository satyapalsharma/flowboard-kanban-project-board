export interface Team {
  id: string;
  name: string;
}

export interface CommitRecord {
  id: string;
  authorEmail: string;
  message: string;
  committedAt: string;
  sha?: string | null;
  repository?: string | null;
}

export interface WeeklyCommit {
  week: string;
  count: number;
}

export interface CommitStats {
  totalCommits: number;
  currentStreak: number;
  longestStreak: number;
  commitsPerWeek: number;
  commitsLast7Days: number;
  weeklyCommits: WeeklyCommit[];
}

export interface MemberProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  teams: Team[];
  stats: CommitStats;
  recentCommits: CommitRecord[];
}

export interface MemberApiResponse {
  member: MemberProfile;
}

export interface MemberApiError {
  error: string;
}
