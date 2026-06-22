import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/src/lib/api";
import { requireUser } from "@/src/lib/auth";
import {
  exchangeCodeForToken,
  fetchGitHubUser,
} from "@/src/lib/github";
import { db } from "@/src/lib/db";

export const dynamic = "force-dynamic";

const STATE_COOKIE = "github_oauth_state";
const DASHBOARD_URL =
  process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

function redirectToDashboard(message: string): NextResponse {
  return NextResponse.redirect(`${DASHBOARD_URL}/dashboard?${message}`);
}

/**
 * GET /api/github/callback
 * Exchanges the OAuth code for a token, persists it to the user, and
 * redirects back to the dashboard.
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse> {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const errorParam = searchParams.get("error");

  try {
    if (errorParam) {
      return redirectToDashboard(
        `github_error=${encodeURIComponent(errorParam)}`
      );
    }

    if (!code) {
      return redirectToDashboard("github_error=missing_code");
    }

    const savedState = request.cookies.get(STATE_COOKIE)?.value;
    if (!state || !savedState || state !== savedState) {
      return redirectToDashboard("github_error=invalid_state");
    }

    const { token } = await exchangeCodeForToken(code);
    const githubUser = await fetchGitHubUser(token);
    const user = await requireUser();

    await db.user.update({
      where: { id: user.id },
      data: {
        githubToken: token,
        githubUsername: githubUser.login,
      },
    });

    const response = redirectToDashboard("github=connected");
    response.cookies.delete(STATE_COOKIE);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
