import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateTeamDigest, renderDigestHtml } from "@/lib/digest";
import { sendEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

/**
 * Result of sending a digest for a single team.
 */
interface DigestSendResult {
  teamId: string;
  teamName: string;
  recipients: number;
}

/**
 * Weekly cron endpoint that generates and emails a digest for every team.
 *
 * Protected by a secret token passed as a query parameter, e.g.:
 *   GET /api/cron/digest?token=<CRON_SECRET>
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const secret = process.env.CRON_SECRET;
  const token = request.nextUrl.searchParams.get("token");

  if (!secret || token !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const until = new Date();
  const since = new Date(until);
  since.setDate(since.getDate() - 7);

  const teams = await prisma.team.findMany({
    include: {
      memberships: {
        include: { user: true },
      },
    },
  });

  const sent: DigestSendResult[] = [];

  for (const team of teams) {
    const digest = await generateTeamDigest(team.id, { since, until });

    const emails = team.memberships
      .map((membership) => membership.user.email)
      .filter((email): email is string => Boolean(email));

    if (emails.length === 0) {
      continue;
    }

    await sendEmail({
      to: emails,
      subject: `Weekly Digest: ${team.name}`,
      html: renderDigestHtml(digest),
    });

    sent.push({
      teamId: team.id,
      teamName: team.name,
      recipients: emails.length,
    });
  }

  return NextResponse.json({
    ok: true,
    since,
    until,
    sent,
  });
}
