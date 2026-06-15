import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { resolveCurrentUserId } from "@/lib/current-user";
import { toAppError, NotFoundError, ForbiddenError, ConflictError } from "@/lib/errors";

const addMemberSchema = z.object({
  email: z.string().trim().email("A valid email is required"),
  role: z.enum(["ADMIN", "MEMBER"]).default("MEMBER"),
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

    const user = await prisma.user.upsert({
      where: { email: parsed.data.email },
      update: {},
      create: { email: parsed.data.email },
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
