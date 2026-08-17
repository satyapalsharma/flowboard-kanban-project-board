import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { resolveCurrentUserId } from "@/lib/current-user";
import { toAppError, NotFoundError, ForbiddenError, ConflictError } from "@/lib/errors";

const inviteSchema = z.object({
  email: z.string().trim().email("A valid email is required"),
  role: z.enum(["ADMIN", "MEMBER"]).default("MEMBER"),
});

/** POST /api/teams/[id]/invite — create a pending membership with role MEMBER. */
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
      throw new ForbiddenError("Only admins can invite members");
    }

    const body = await req.json().catch(() => ({}));
    const parsed = inviteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    // Find or create the invited user by email. Newly invited users have no
    // password yet, so we store an unusable placeholder hash and derive a
    // display name from the email address. They can set a real password when
    // they accept the invitation.
    const invitedUser = await prisma.user.upsert({
      where: { email: parsed.data.email },
      update: {},
      create: {
        email: parsed.data.email,
        passwordHash: "",
        name: parsed.data.email.split("@")[0] || parsed.data.email,
      },
    });

    // Prevent duplicate memberships.
    const existing = await prisma.membership.findUnique({
      where: { teamId_userId: { teamId: id, userId: invitedUser.id } },
    });
    if (existing) {
      throw new ConflictError("User is already a member of this team");
    }

    const membership = await prisma.membership.create({
      data: {
        teamId: id,
        userId: invitedUser.id,
        role: parsed.data.role,
      },
    });

    // TODO: send an invitation email with a link. For now we just create the
    // pending membership with role MEMBER.

    return NextResponse.json(
      {
        invite: {
          membershipId: membership.id,
          status: "pending",
          email: parsed.data.email,
          role: membership.role,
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
