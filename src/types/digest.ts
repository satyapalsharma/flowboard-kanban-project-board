/**
 * Digest email types.
 *
 * Digest emails summarize a team's velocity over a period and are sent
 * on a schedule (daily or weekly).
 */
import type { BaseEntity, EntityId, ISODateString } from "./index";
import type { VelocityReport } from "./velocity";

/** Supported digest delivery frequencies. */
export type DigestFrequency = "daily" | "weekly";

/** A scheduled digest subscription for a team. */
export interface DigestSubscription extends BaseEntity {
  teamId: EntityId;
  frequency: DigestFrequency;
  /** List of recipient email addresses. */
  recipients: string[];
  /** Whether the digest is currently enabled. */
  enabled: boolean;
  /** ISO timestamp of the last successful send. */
  lastSentAt: ISODateString | null;
}

/** A rendered digest ready to be sent. */
export interface DigestEmail {
  subscriptionId: EntityId;
  teamId: EntityId;
  teamName: string;
  subject: string;
  /** Plain-text body. */
  textBody: string;
  /** HTML body. */
  htmlBody: string;
  recipients: string[];
  /** The velocity report backing this digest. */
  report: VelocityReport;
}

/** A record of a sent digest for audit/history. */
export interface DigestLogEntry extends BaseEntity {
  subscriptionId: EntityId;
  teamId: EntityId;
  recipients: string[];
  subject: string;
  /** ISO timestamp of the send. */
  sentAt: ISODateString;
  /** Delivery status. */
  deliveryStatus: "sent" | "failed";
  /** Error message when status is "failed". */
  error: string | null;
}
