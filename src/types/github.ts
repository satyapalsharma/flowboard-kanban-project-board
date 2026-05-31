/**
 * GitHub integration types.
 *
 * These mirror the subset of the GitHub REST API that DevSync consumes.
 * The client is lazy-loaded and fails gracefully when credentials are absent.
 */
import type { BaseEntity, EntityId, ISODateString } from "./index";

/** A GitHub connection bound to a team. */
export interface GitHubConnection extends BaseEntity {
  teamId: EntityId;
  /** GitHub org or owner name. */
  owner: string;
  /** OAuth access token (encrypted at rest in production). */
  accessToken: string;
  /** Scopes granted to the token. */
  scopes: string[];
  /** When the token was last verified against the GitHub API. */
  lastVerifiedAt: ISODateString | null;
}

/** A raw commit as returned by the GitHub API. */
export interface GitHubCommit {
  sha: string;
  repositoryName: string;
  authorEmail: string;
  authorName: string | null;
  message: string;
  authoredAt: ISODateString;
  additions: number;
  deletions: number;
}

/** A repository as returned by the GitHub API. */
export interface GitHubRepository {
  name: string;
  owner: string;
  defaultBranch: string;
  /** Whether the repo is private. */
  private: boolean;
  updatedAt: ISODateString;
}

/** Options for fetching commits from GitHub. */
export interface FetchCommitsOptions {
  owner: string;
  repository: string;
  /** ISO timestamp; only commits after this are returned. */
  since: ISODateString;
  /** ISO timestamp; only commits before this are returned. */
  until?: ISODateString;
  /** Max commits to fetch per page. */
  perPage?: number;
  /** Max pages to fetch before stopping. */
  maxPages?: number;
}

/** The result of a sync run against a team's repositories. */
export interface SyncResult {
  teamId: EntityId;
  /** Number of commits newly ingested. */
  ingested: number;
  /** Number of commits skipped (already present). */
  skipped: number;
  /** Number of repositories scanned. */
  repositoriesScanned: number;
  /** Errors encountered per repository, keyed by repo name. */
  errors: Record<string, string>;
  startedAt: ISODateString;
  finishedAt: ISODateString;
}
