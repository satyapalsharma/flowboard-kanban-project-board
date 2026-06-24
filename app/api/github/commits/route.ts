import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/src/lib/api";
import { requireUser } from "@/src/lib/auth";
import { fetchCommitActivity } from "@/src/lib/github";
import { BadRequestError, UnauthorizedError } from "@/src/lib/errors";

export const dynamic = "force-dynamic";

/**
 * GET /api/github/commits?repo=<owner/name>[&since=...][&until=...]
 * Returns commit activity for a given repository.
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse> {
  try {
    const user = await requireUser();

    if (!user.githubToken) {
      throw new UnauthorizedError(
        "GitHub account is not connected for this user"
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const repo = searchParams.get("repo") ?? "";
    if (!repo.trim()) {
      throw new BadRequestError(
        "Missing required query parameter: repo"
      );
    }

    const since = searchParams.get("since") ?? undefined;
    const until = searchParams.get("until") ?? undefined;

    const commits = await fetchCommitActivity(user.githubToken, repo, {
      since,
      until,
    });

    return NextResponse.json({ repo, commits });
  } catch (error) {
    return handleApiError(error);
  }
}
