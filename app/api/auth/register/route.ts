import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/src/lib/db";
import { hashPassword } from "@/src/lib/auth";
import { ConflictError, ValidationError } from "@/src/lib/errors";
import { handleApiError } from "@/src/lib/api";
import type { Prisma } from "@prisma/client";

const registerSchema = z.object({
  email: z.string().trim().email("A valid email is required"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  name: z.string().trim().max(100).optional(),
});

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/register
 * Creates a new user account with the MEMBER role by default.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0]?.message ?? "Invalid input",
        parsed.error.flatten()
      );
    }

    const existing = await db.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictError("A user with this email already exists");
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await db.user.create({
      data: {
        email: parsed.data.email,
        passwordHash,
        name: parsed.data.name ?? null,
        role: "MEMBER",
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export type RegisterUser = Prisma.UserGetPayload<{
  select: {
    id: true;
    email: true;
    name: true;
    role: true;
    createdAt: true;
    updatedAt: true;
  };
}>;
