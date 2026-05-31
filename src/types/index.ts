/**
 * Shared, cross-cutting types used across every DevSync feature.
 *
 * These are intentionally framework-agnostic so that API routes, services,
 * and UI components can all import from a single source of truth.
 */

/** ISO-8601 UTC timestamp string (e.g. "2025-06-01T12:00:00.000Z"). */
export type ISODateString = string;

/** A stable, opaque identifier (UUID v4 by default). */
export type EntityId = string;

/** The lifecycle status of any persisted entity. Soft-deletes keep audit history for analytics. */
export type EntityStatus = "active" | "archived" | "deleted";

/** Base shape shared by every persisted record. */
export interface BaseEntity {
  id: EntityId;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  status: EntityStatus;
}

/** Standard pagination metadata returned by list endpoints. */
export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

/** Standard envelope for paginated list responses. */
export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

/** A named time range used across analytics and digest features. */
export type TimeRangeKey =
  | "last24h"
  | "last7d"
  | "last30d"
  | "last90d"
  | "lastYear";

/** A single data point on a time-series chart. */
export interface TimeSeriesPoint {
  /** Bucket label, e.g. "2025-06-01" or "2025-06-01T00:00:00Z". */
  bucket: string;
  /** Bucket start as an ISO timestamp. */
  timestamp: ISODateString;
  /** Aggregated value for the bucket. */
  value: number;
}

/** A generic key/value pair used for configuration and metadata. */
export interface KeyValuePair {
  key: string;
  value: string;
}
