import { NextRequest, NextResponse } from "next/server";
import {
  handleGitHubWebhook,
  verifyGitHubSignature,
} from "@/lib/github-webhook";

export const dynamic = "force-dynamic";

/**
 * GitHub webhook endpoint.
 *
 * Receives POST requests from GitHub, verifies the X-Hub-Signature-256 header
 * against GITHUB_WEBHOOK_SECRET, and dispatches events to the appropriate
 * handler. Returns 200 quickly and handles errors gracefully.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const event = request.headers.get("x-github-event");
  const signature = request.headers.get("x-hub-signature-256");

  const rawBody = await request.text().catch(() => "");

  if (!verifyGitHubSignature(signature, rawBody)) {
    return NextResponse.json(
      { error: "Invalid signature" },
      { status: 401 }
    );
  }

  if (!event) {
    return NextResponse.json(
      { error: "Missing X-GitHub-Event header" },
      { status: 400 }
    );
  }

  let payload: unknown;
  try {
    payload = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  try {
    await handleGitHubWebhook(event, payload as never);
  } catch (error) {
    console.error("[github-webhook] failed to process event", event, error);
    // Acknowledge receipt even if processing failed so GitHub does not retry
    // indefinitely; the error is logged for investigation.
    return NextResponse.json(
      { received: true, error: "Event processing failed" },
      { status: 200 }
    );
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
