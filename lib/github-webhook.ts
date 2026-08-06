import crypto from "crypto";
import { prisma } from "@/lib/prisma";

/**
 * Types for GitHub webhook payloads (subset of the full payloads).
 * These cover the fields we need to create/update work items and statuses.
 */

export interface GitHubUser {
  login: string;
  id: number;
  name?: string | null;
  email?: string | null;
}

export interface GitHubRepository {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  url: string;
}

export interface GitHubPullRequest {
  id: number;
  number: number;
  title: string;
  state: "open" | "closed";
  html_url: string;
  user: GitHubUser;
  merged_at: string | null;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  head?: {
    ref: string;
    sha: string;
  };
  base?: {
    ref: string;
    sha: string;
  };
}

export interface GitHubCommit {
  id: string;
  message: string;
  timestamp: string;
  author: {
    name: string;
    email: string;
    username?: string;
  };
}

export interface GitHubPushPayload {
  ref: string;
  before: string;
  after: string;
  created: boolean;
  deleted: boolean;
  forced: boolean;
  pusher: {
    name: string;
    email: string;
  };
  repository: GitHubRepository;
  commits: GitHubCommit[];
  head_commit: GitHubCommit | null;
}

export interface GitHubPullRequestPayload {
  action:
    | "opened"
    | "closed"
    | "edited"
    | "reopened"
    | "synchronize"
    | "ready_for_review"
    | "converted_to_draft"
    | "labeled"
    | "unlabeled"
    | "assigned"
    | "unassigned"
    | "review_requested"
    | "review_request_removed"
    | "locked"
    | "unlocked"
    | "auto_merge_enabled"
    | "auto_merge_disabled";
  number: number;
  pull_request: GitHubPullRequest;
  repository: GitHubRepository;
  sender: GitHubUser;
}

export type GitHubWebhookPayload =
  | GitHubPushPayload
  | GitHubPullRequestPayload;

/**
 * Verify the X-Hub-Signature-256 header against the raw request body using
 * the secret stored in GITHUB_WEBHOOK_SECRET.
 *
 * Returns true when the signature is valid, false otherwise.
 */
export function verifyGitHubSignature(
  signature: string | null,
  rawBody: string,
  secret?: string
): boolean {
  const webhookSecret = secret ?? process.env.GITHUB_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return false;
  }
  if (!signature) {
    return false;
  }

  const expected = `sha256=${crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody, "utf8")
    .digest("hex")}`;

  // Use a constant-time comparison to avoid timing attacks.
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

/**
 * Find the repository by its GitHub full name (e.g. "owner/repo").
 * Returns null when the repository is not tracked in the database.
 */
async function findRepository(
  fullName: string
): Promise<{ id: string } | null> {
  return prisma.repository.findUnique({
    where: { fullName },
    select: { id: true },
  });
}

/**
 * Upsert a repository into the database so that subsequent events can
 * reference it. Returns the repository id.
 */
async function upsertRepository(
  repo: GitHubRepository
): Promise<{ id: string }> {
  return prisma.repository.upsert({
    where: { fullName: repo.full_name },
    update: {
      name: repo.name,
      url: repo.html_url || repo.url,
    },
    create: {
      name: repo.name,
      fullName: repo.full_name,
      url: repo.html_url || repo.url,
    },
  });
}

/**
 * Handle a "push" event. Creates CommitRecord rows for each commit in the
 * push. Uses the repository's full name to link commits to the tracked repo.
 */
async function handlePush(payload: GitHubPushPayload): Promise<void> {
  const repository = await upsertRepository(payload.repository);

  if (payload.deleted || payload.commits.length === 0) {
    return;
  }

  const commits = payload.commits.map((commit) => ({
    repositoryId: repository.id,
    sha: commit.id,
    message: commit.message,
    authorName: commit.author?.name || payload.pusher?.name || "Unknown",
    authorEmail: commit.author?.email || payload.pusher?.email || "",
    committedAt: new Date(commit.timestamp),
  }));

  // Insert commits one by one, ignoring duplicate SHAs for the same repo.
  for (const commit of commits) {
    await prisma.commitRecord.upsert({
      where: {
        repositoryId_sha: {
          repositoryId: commit.repositoryId,
          sha: commit.sha,
        },
      },
      update: {
        message: commit.message,
        authorName: commit.authorName,
        authorEmail: commit.authorEmail,
        committedAt: commit.committedAt,
      },
      create: commit,
    });
  }
}

/**
 * Handle a "pull_request" event. The current schema has no dedicated work
 * item model, so we record PR activity by upserting the repository and
 * logging commits for the head SHA when available. This keeps the handler
 * idempotent and safe to extend once a work-item model is introduced.
 */
async function handlePullRequest(
  payload: GitHubPullRequestPayload
): Promise<void> {
  const repository = await upsertRepository(payload.repository);
  const pr = payload.pull_request;

  // Record the head commit so PR activity shows up in commit history.
  if (pr.head?.sha) {
    await prisma.commitRecord.upsert({
      where: {
        repositoryId_sha: {
          repositoryId: repository.id,
          sha: pr.head.sha,
        },
      },
      update: {
        message: pr.title,
        authorName: pr.user?.name || pr.user?.login || "Unknown",
        authorEmail: pr.user?.email || "",
        committedAt: new Date(pr.updated_at || pr.created_at),
      },
      create: {
        repositoryId: repository.id,
        sha: pr.head.sha,
        message: pr.title,
        authorName: pr.user?.name || pr.user?.login || "Unknown",
        authorEmail: pr.user?.email || "",
        committedAt: new Date(pr.updated_at || pr.created_at),
      },
    });
  }
}

/**
 * Dispatch an incoming webhook event to the appropriate handler based on the
 * X-GitHub-Event header.
 */
export async function handleGitHubWebhook(
  event: string,
  payload: GitHubWebhookPayload
): Promise<void> {
  switch (event) {
    case "push":
      await handlePush(payload as GitHubPushPayload);
      break;
    case "pull_request":
      await handlePullRequest(payload as GitHubPullRequestPayload);
      break;
    default:
      // Unknown events are acknowledged but ignored.
      break;
  }
}
