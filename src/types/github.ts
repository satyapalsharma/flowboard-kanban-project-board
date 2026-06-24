import type { BaseEntity } from "./index";

export interface GitHubConnection extends BaseEntity {
  userId: string;
  githubToken: string;
  githubUsername: string;
  githubUserId?: string;
  scope?: string;
  lastSyncedAt?: string;
}

export interface GitHubCommit {
  sha: string;
  message: string;
  url: string;
  author: string;
  authorEmail?: string;
  authorDate: string;
  committerDate: string;
}

export interface GitHubRepository {
  id: string;
  name: string;
  fullName: string;
  url: string;
  description: string | null;
  isPrivate: boolean;
  isFork: boolean;
  defaultBranch: string;
  updatedAt: string;
  language: string | null;
  stars: number;
}

export interface FetchCommitsOptions {
  since?: string;
  until?: string;
  page?: number;
  perPage?: number;
}

export interface SyncResult {
  repo: string;
  added: number;
  updated: number;
  skipped: number;
  errors: number;
}
