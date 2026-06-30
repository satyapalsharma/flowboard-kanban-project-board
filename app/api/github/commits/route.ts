import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { fetchCommitActivity } from "@/lib/github";
import { BadRequestError, UnauthorizedError } from "@/lib/errors";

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
