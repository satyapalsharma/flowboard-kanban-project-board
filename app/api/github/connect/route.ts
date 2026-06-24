import { NextResponse } from "next/server";
import { handleApiError } from "@/src/lib/api";
import { requireUser } from "@/src/lib/auth";
import { getGitHubAuthURL } from "@/src/lib/github";
import { newToken } from "@/src/lib/ids";

export const dynamic = "force-dynamic";

const STATE_COOKIE = "github_oauth_state";

/**
 * GET /api/github/connect
 * Redirects the authenticated user to GitHub's OAuth authorization screen.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const state = newToken(32);
    const authUrl = getGitHubAuthURL(state);

    const response = NextResponse.redirect(authUrl);
    response.cookies.set(STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
