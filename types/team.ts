/**
 * Shared team membership and role-based access control types.
 *
 * These types back `src/lib/roles.ts` and are intentionally kept
 * self-contained (no cross-module imports) so they can be imported
 * from anywhere in the app without introducing dependency cycles.
 *
 * Roles are hierarchical: OWNER > ADMIN > MEMBER > VIEWER.
 * Higher roles implicitly grant the permissions of lower roles.
 */

/** The set of roles a user can hold within a team. */
export type TeamRole = "owner" | "admin" | "member" | "viewer";

/** A single permission check result. */
export interface PermissionCheck {
  allowed: boolean;
  role: TeamRole | null;
  reason?: string;
}
