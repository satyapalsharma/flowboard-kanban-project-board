/**
 * Authentication, JWT, and role-based access control types.
 */

/** Roles a user can hold. ADMIN outranks MEMBER. */
export type AuthRole = "ADMIN" | "MEMBER";

/** Minimal serialized shape returned to API consumers. */
export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  role: AuthRole;
  createdAt: string;
}

/** Claims embedded in the signed JWT. */
export interface TokenPayload {
  /** The signed-in user id. */
  sub: string;
  /** The signed-in user's role. */
  role: AuthRole;
  /** JWT issued-at (seconds since epoch). */
  iat?: number;
  /** JWT expiration (seconds since epoch). */
  exp?: number;
}

/** A user attached to the request by middleware/auth helpers. */
export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  role: AuthRole;
}

export interface RegisterInput {
  email: string;
  password: string;
  name?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  token: string;
  user: AuthUser;
}
