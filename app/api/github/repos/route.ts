import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { fetchUserRepos } from "@/lib/github";
import { UnauthorizedError } from "@/lib/errors";

export const dynamic = "force-dynamic";

/**
 * GET /api/github/repos
 * Returns the GitHub repositories available to the authenticated user.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const user = await requireUser();

    if (!user.githubToken) {
      throw new UnauthorizedError(
        "GitHub account is not connected for this user"
      );
    }

    const repos = await fetchUserRepos(user.githubToken);
    return NextResponse.json({ repos });
  } catch (error) {
    return handleApiError(error);
  }
}
