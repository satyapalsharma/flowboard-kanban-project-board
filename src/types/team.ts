/**
 * Team membership and role-based access control types.
 *
 * Roles are hierarchical: OWNER > ADMIN > MEMBER > VIEWER.
 * Higher roles implicitly grant the permissions of lower roles.
 */
import type { BaseEntity, EntityId, ISODateString } from "./index";

/**
 * The set of roles a user can hold within a team.
 * Keep this union in sync with `src/lib/roles.ts`.
 */
export type TeamRole = "owner" | "admin" | "member" | "viewer";

/** A team that groups members and tracks velocity together. */
export interface Team extends BaseEntity {
  name: string;
  slug: string;
  description: string | null;
  /** GitHub org or owner name this team is bound to, if any. */
  githubOrg: string | null;
  /** List of repository names tracked by this team. */
  repositoryNames: string[];
  /** The user id of the team creator. */
  ownerId: EntityId;
}

/** A user's membership in a team, carrying their role. */
export interface TeamMembership extends BaseEntity {
  teamId: EntityId;
  userId: EntityId;
  role: TeamRole;
  /** When the user last contributed a commit (used for activity). */
  lastActiveAt: ISODateString | null;
}

/** A user account in the system. */
export interface User extends BaseEntity {
  email: string;
  name: string | null;
  /** GitHub username, if linked. */
  githubUsername: string | null;
  /** URL to the user's avatar. */
  avatarUrl: string | null;
}

/** Payload used when inviting a user to a team. */
export interface InviteInput {
  email: string;
  role: TeamRole;
}

/** Result of an invitation attempt. */
export interface InviteResult {
  /** True when the invite was accepted/created. */
  accepted: boolean;
  /** The membership id when accepted, otherwise null. */
  membershipId: EntityId | null;
  /** Human-readable reason when not accepted. */
  reason?: string;
}

/** A single permission check result. */
export interface PermissionCheck {
  allowed: boolean;
  role: TeamRole | null;
  reason?: string;
}
