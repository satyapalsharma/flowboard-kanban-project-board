/**
 * Velocity analytics types.
 *
 * Velocity is measured as commits per unit of time, bucketed for charts.
 */
import type { BaseEntity, EntityId, ISODateString, TimeSeriesPoint } from "./index";

/** A single commit captured from GitHub. */
export interface CommitRecord extends BaseEntity {
  /** GitHub commit SHA. */
  sha: string;
  /** The repository the commit belongs to. */
  repositoryName: string;
  /** The team this commit is attributed to. */
  teamId: EntityId;
  /** The user who authored the commit. */
  authorId: EntityId | null;
  /** Author email from the commit. */
  authorEmail: string;
  /** Commit message subject line. */
  message: string;
  /** When the commit was authored (not when it was synced). */
  authoredAt: ISODateString;
  /** Number of lines added. */
  additions: number;
  /** Number of lines deleted. */
  deletions: number;
}

/** Aggregated velocity for a single bucket (day/week). */
export interface VelocityBucket {
  bucket: string;
  timestamp: ISODateString;
  commitCount: number;
  additions: number;
  deletions: number;
  /** Number of distinct authors in this bucket. */
  activeAuthors: number;
}

/** Per-author velocity summary. */
export interface AuthorVelocity {
  authorId: EntityId | null;
  authorEmail: string;
  authorName: string | null;
  commitCount: number;
  additions: number;
  deletions: number;
  /** Average commits per active day. */
  commitsPerDay: number;
}

/** Per-repository velocity summary. */
export interface RepositoryVelocity {
  repositoryName: string;
  commitCount: number;
  additions: number;
  deletions: number;
  activeAuthors: number;
}

/** A complete velocity report for a team over a time range. */
export interface VelocityReport {
  teamId: EntityId;
  /** Inclusive start of the range. */
  from: ISODateString;
  /** Inclusive end of the range. */
  to: ISODateString;
  totalCommits: number;
  totalAdditions: number;
  totalDeletions: number;
  activeAuthors: number;
  /** Commits per day averaged across the range. */
  commitsPerDay: number;
  /** Time-series suitable for charting. */
  series: TimeSeriesPoint[];
  /** Per-author breakdown, sorted by commit count desc. */
  byAuthor: AuthorVelocity[];
  /** Per-repository breakdown, sorted by commit count desc. */
  byRepository: RepositoryVelocity[];
}

/** A persisted snapshot of a velocity report (for history). */
export interface VelocitySnapshot extends BaseEntity {
  teamId: EntityId;
  from: ISODateString;
  to: ISODateString;
  totalCommits: number;
  commitsPerDay: number;
  activeAuthors: number;
  /** JSON-encoded VelocityReport for later retrieval. */
  payload: string;
}
