import "server-only";
import {
  BadRequestError,
  InternalServerError,
  NotFoundError,
  RateLimitError,
  UnauthorizedError,
} from "@/src/lib/errors";
import type {
  FetchCommitsOptions,
  GitHubCommit,
  GitHubRepository,
} from "@/src/types/github";

export const GITHUB_AUTH_URL = "https://github.com/login/oauth/authorize";
export const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
export const GITHUB_API_URL = "https://api.github.com";

const GITHUB_SCOPES = ["read:user", "repo"];
const GITHUB_API_VERSION = "2022-11-28";

interface GitHubOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

interface GitHubTokenResponse {
  access_token?: string;
  token_type?: string;
  scope?: string;
  error?: string;
  error_description?: string;
}

interface GitHubApiUser {
  login: string;
  id: number;
  name: string | null;
  email: string | null;
}

interface GitHubApiRepo {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  fork: boolean;
  private: boolean;
  default_branch: string;
  updated_at: string;
  stargazers_count: number;
  language: string | null;
}

interface GitHubApiCommitAuthor {
  name: string;
  email: string;
  date: string;
}

interface GitHubApiCommit {
  sha: string;
  html_url: string;
  commit: {
    author: GitHubApiCommitAuthor;
    committer: GitHubApiCommitAuthor;
    message: string;
  };
  author: { login: string } | null;
  committer: { login: string } | null;
}

function loadOAuthConfig(): GitHubOAuthConfig {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const redirectUri =
    process.env.GITHUB_REDIRECT_URI ?? `${appUrl}/api/github/callback`;

  if (!clientId || !clientSecret) {
    throw new InternalServerError(
      "GitHub OAuth is not configured. Missing GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET."
    );
  }

  return { clientId, clientSecret, redirectUri };
}

function githubHeaders(token?: string): HeadersInit {
  return {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": GITHUB_API_VERSION,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function throwGitHubError(res: Response): never {
  if (res.status === 400 || res.status === 422) {
    throw new BadRequestError("GitHub rejected the request parameters");
  }
  if (res.status === 401 || res.status === 403) {
    throw new UnauthorizedError(
      "GitHub authentication failed or the access token is invalid"
    );
  }
  if (res.status === 404) {
    throw new NotFoundError("The requested GitHub resource was not found");
  }
  if (res.status === 429) {
    throw new RateLimitError("GitHub API rate limit exceeded");
  }
  throw new InternalServerError(
    `GitHub API request failed with status ${res.status}`
  );
}

/**
 * Builds the GitHub authorization URL used to begin the OAuth flow.
 */
export function getGitHubAuthURL(state: string): string {
  const { clientId, redirectUri } = loadOAuthConfig();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: GITHUB_SCOPES.join(" "),
    state,
    allow_signup: "true",
  });
  return `${GITHUB_AUTH_URL}?${params.toString()}`;
}

interface ExchangeResult {
  token: string;
  scope: string;
}

/**
 * Exchanges an OAuth authorization code for an access token.
 */
export async function exchangeCodeForToken(
  code: string
): Promise<ExchangeResult> {
  if (!code) {
    throw new BadRequestError("Missing GitHub OAuth authorization code");
  }
  const { clientId, clientSecret, redirectUri } = loadOAuthConfig();

  const res = await fetch(GITHUB_TOKEN_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as GitHubTokenResponse;

  if (!res.ok || !data.access_token || data.error) {
    throw new UnauthorizedError(
      `Failed to exchange GitHub OAuth code${
        data.error_description
          ? `: ${data.error_description} (${data.error ?? "error"})`
          : ""
      }`
    );
  }

  return { token: data.access_token, scope: data.scope ?? "" };
}

/**
 * Fetches the authenticated GitHub user's profile to obtain their username.
 */
export async function fetchGitHubUser(token: string): Promise<GitHubApiUser> {
  if (!token) {
    throw new UnauthorizedError("Missing GitHub access token");
  }
  const res = await fetch(`${GITHUB_API_URL}/user`, {
    headers: githubHeaders(token),
  });
  if (!res.ok) {
    throwGitHubError(res);
  }
  return (await res.json()) as GitHubApiUser;
}

function mapRepository(repo: GitHubApiRepo): GitHubRepository {
  return {
    id: String(repo.id),
    name: repo.name,
    fullName: repo.full_name,
    url: repo.html_url,
    description: repo.description,
    isPrivate: repo.private,
    isFork: repo.fork,
    defaultBranch: repo.default_branch,
    updatedAt: repo.updated_at,
    language: repo.language,
    stars: repo.stargazers_count,
  };
}

/**
 * Fetches the repositories available to the authenticated user.
 */
export async function fetchUserRepos(
  token: string
): Promise<GitHubRepository[]> {
  if (!token) {
    throw new UnauthorizedError("Missing GitHub access token");
  }
  const params = new URLSearchParams({
    per_page: "100",
    affiliation: "owner,collaborator,organization_member",
    sort: "updated",
  });
  const res = await fetch(
    `${GITHUB_API_URL}/user/repos?${params.toString()}`,
    {
      headers: githubHeaders(token),
    }
  );
  if (!res.ok) {
    throwGitHubError(res);
  }
  const repos = (await res.json()) as GitHubApiRepo[];
  return repos.map(mapRepository);
}

function mapCommit(commit: GitHubApiCommit): GitHubCommit {
  return {
    sha: commit.sha,
    message: commit.commit.message,
    url: commit.html_url,
    author: commit.author?.login ?? commit.commit.author.name,
    authorEmail: commit.commit.author.email,
    authorDate: commit.commit.author.date,
    committerDate: commit.commit.committer.date,
  };
}

/**
 * Fetches recent commit activity for an owner/repo. `repoName` may be either
 * `owner/repo` or a plain repository name.
 */
export async function fetchCommitActivity(
  token: string,
  repoName: string,
  options: FetchCommitsOptions = {}
): Promise<GitHubCommit[]> {
  if (!token) {
    throw new UnauthorizedError("Missing GitHub access token");
  }
  if (!repoName) {
    throw new BadRequestError("Missing repository name");
  }

  const params = new URLSearchParams({
    per_page: String(options.perPage ?? 100),
    ...(options.page ? { page: String(options.page) } : {}),
    ...(options.since ? { since: options.since } : {}),
    ...(options.until ? { until: options.until } : {}),
  });

  const res = await fetch(
    `${GITHUB_API_URL}/repos/${encodeURIComponent(
      repoName
    )}/commits?${params.toString()}`,
    {
      headers: githubHeaders(token),
    }
  );
  if (!res.ok) {
    throwGitHubError(res);
  }
  const commits = (await res.json()) as GitHubApiCommit[];
  return commits.map(mapCommit);
}
