/**
 * Role-based access control helpers.
 *
 * Roles are hierarchical: OWNER > ADMIN > MEMBER > VIEWER.
 * A role implicitly grants every permission of the roles below it.
 */
import type { TeamRole, PermissionCheck } from "@/types/team";

/** Ordered from most to least privileged. */
export const ROLE_ORDER: TeamRole[] = ["owner", "admin", "member", "viewer"];

/** Named permission keys used across the app. */
export type Permission =
  | "team.read"
  | "team.update"
  | "team.delete"
  | "member.invite"
  | "member.remove"
  | "member.manage"
  | "velocity.read"
  | "github.connect"
  | "digest.manage";

/** Minimum role required for each permission. */
const PERMISSION_MIN_ROLE: Record<Permission, TeamRole> = {
  "team.read": "viewer",
  "velocity.read": "viewer",
  "team.update": "admin",
  "member.invite": "admin",
  "member.remove": "admin",
  "member.manage": "admin",
  "github.connect": "admin",
  "digest.manage": "admin",
  "team.delete": "owner",
};

/** Rank a role; lower number = more privileged. */
export function roleRank(role: TeamRole): number {
  return ROLE_ORDER.indexOf(role);
}

/** True when `role` is at least as privileged as `minimum`. */
export function hasRole(role: TeamRole, minimum: TeamRole): boolean {
  return roleRank(role) <= roleRank(minimum);
}

/** True when the role grants the given permission. */
export function can(role: TeamRole | null | undefined, permission: Permission): boolean {
  if (!role) {
    return false;
  }
  return hasRole(role, PERMISSION_MIN_ROLE[permission]);
}

/**
 * Check a permission and return a structured result suitable for API handlers.
 */
export function checkPermission(
  role: TeamRole | null | undefined,
  permission: Permission,
): PermissionCheck {
  if (!role) {
    return { allowed: false, role: null, reason: "No team role assigned" };
  }
  if (can(role, permission)) {
    return { allowed: true, role };
  }
  return {
    allowed: false,
    role,
    reason: `Role "${role}" does not grant "${permission}"`,
  };
}