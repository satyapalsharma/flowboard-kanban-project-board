/**
 * Team management types shared between the API and the UI.
 */
import type { TeamRole as PrismaTeamRole } from "@prisma/client";

/** Role a user can hold within a team. */
export type TeamRole = PrismaTeamRole; // "ADMIN" | "MEMBER"

/** A team as returned by the API. */
export interface Team {
  id: string;
  name: string;
  createdAt: string;
}

/** A membership record with the joined user embedded. */
export interface TeamMember {
  id: string;
  teamId: string;
  userId: string;
  role: TeamRole;
  joinedAt: string;
  user: {
    id: string;
    email: string;
    name: string | null;
  };
}

/** Team details including its members. */
export interface TeamDetail extends Team {
  members: TeamMember[];
}

/** Payload for creating a team. */
export interface CreateTeamInput {
  name: string;
}

/** Payload for updating a team. */
export interface UpdateTeamInput {
  name: string;
}

/** Payload for inviting a user to a team. */
export interface InviteInput {
  email: string;
  role?: TeamRole;
}

/** Payload for adding a member directly. */
export interface AddMemberInput {
  email: string;
  role?: TeamRole;
}

/** Result of an invite request. */
export interface InviteResult {
  membershipId: string;
  status: "pending";
  email: string;
  role: TeamRole;
}
