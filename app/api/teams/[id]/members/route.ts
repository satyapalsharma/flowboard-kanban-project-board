import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { resolveCurrentUserId } from "@/lib/current-user";
import {
  toAppError,
  NotFoundError,
  ForbiddenError,
  ConflictError,
} from "@/lib/errors";

const addMemberSchema = z.object({
  email: z.string().trim().email("A valid email is required"),
  role: z.enum(["ADMIN", "MEMBER"]).default("MEMBER"),
});

const assignRoleSchema = z.object({
  memberId: z.string().min(1, "memberId is required"),
  role: z.enum(["ADMIN", "MEMBER"]),
});

/** POST /api/teams/[id]/members — add a member directly (admin only). */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const userId = await resolveCurrentUserId(req);
    const { id } = params;

    const adminMembership = await prisma.membership.findUnique({
      where: { teamId_userId: { teamId: id, userId } },
    });
    if (!adminMembership) {
      throw new NotFoundError("Team not found");
    }
    if (adminMembership.role !== "ADMIN") {
      throw new ForbiddenError("Only admins can add members");
    }

    const body = await req.json().catch(() => ({}));
    const parsed = addMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    // Find or create the user by email. Newly created users have no password
    // yet, so we store an unusable placeholder hash and derive a display name
    // from the email address. They can set a real password later.
    const user = await prisma.user.upsert({
      where: { email: parsed.data.email },
      update: {},
      create: {
        email: parsed.data.email,
        passwordHash: "",
        name: parsed.data.email.split("@")[0] || parsed.data.email,
      },
    });

    const existing = await prisma.membership.findUnique({
      where: { teamId_userId: { teamId: id, userId: user.id } },
    });
    if (existing) {
      throw new ConflictError("User is already a member of this team");
    }

    const membership = await prisma.membership.create({
      data: {
        teamId: id,
        userId: user.id,
        role: parsed.data.role,
      },
      include: { user: true },
    });

    return NextResponse.json(
      {
        member: {
          id: membership.id,
          teamId: membership.teamId,
          userId: membership.userId,
          role: membership.role,
          joinedAt: membership.joinedAt.toISOString(),
          user: {
            id: membership.user.id,
            email: membership.user.email,
            name: membership.user.name,
          },
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      { error: toAppError(error).message },
      { status: toAppError(error).statusCode },
    );
  }
}

/**
 * PATCH /api/teams/[id]/members — assign a role to an existing member
 * (admin only).
 */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const userId = await resolveCurrentUserId(req);
    const { id } = params;

    const adminMembership = await prisma.membership.findUnique({
      where: { teamId_userId: { teamId: id, userId } },
    });
    if (!adminMembership) {
      throw new NotFoundError("Team not found");
    }
    if (adminMembership.role !== "ADMIN") {
      throw new ForbiddenError("Only admins can change member roles");
    }

    const body = await req.json().catch(() => ({}));
    const parsed = assignRoleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const membership = await prisma.membership.findUnique({
      where: { id: parsed.data.memberId },
      include: { user: true },
    });
    if (!membership || membership.teamId !== id) {
      throw new NotFoundError("Member not found in this team");
    }

    const updated = await prisma.membership.update({
      where: { id: membership.id },
      data: { role: parsed.data.role },
      include: { user: true },
    });

    return NextResponse.json({
      member: {
        id: updated.id,
        teamId: updated.teamId,
        userId: updated.userId,
        role: updated.role,
        joinedAt: updated.joinedAt.toISOString(),
        user: {
          id: updated.user.id,
          email: updated.user.email,
          name: updated.user.name,
        },
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: toAppError(error).message },
      { status: toAppError(error).statusCode },
    );
  }
}
