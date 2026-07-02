import { prisma } from "@/lib/prisma";

/**
 * A single contributor's commit summary within a digest window.
 */
export interface DigestContributor {
  /** Display name of the contributor. */
  name: string;
  /** Number of commits authored in the digest window. */
  commitCount: number;
}

/**
 * A generated weekly digest for a single team.
 */
export interface TeamDigest {
  teamId: string;
  teamName: string;
  since: Date;
  until: Date;
  totalCommits: number;
  /** Contributors sorted by commit count, descending. */
  contributors: DigestContributor[];
  /** The contributor with the most commits, or null if there were none. */
  topContributor: DigestContributor | null;
}

/**
 * Date range used to scope a digest.
 */
export interface DigestOptions {
  since: Date;
  until: Date;
}

/**
 * Generates a team velocity digest for the given team and date range.
 *
 * Summarizes total commits and top contributors based on the commit records
 * belonging to the team's members within the provided window.
 */
export async function generateTeamDigest(
  teamId: string,
  options: DigestOptions
): Promise<TeamDigest> {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: { members: true },
  });

  if (!team) {
    throw new Error(`Team not found: ${teamId}`);
  }

  const commits = await prisma.commitRecord.findMany({
    where: {
      member: { teamId },
      committedAt: {
        gte: options.since,
        lte: options.until,
      },
    },
    include: { member: true },
  });

  const contributorMap = new Map<string, DigestContributor>();

  for (const commit of commits) {
    const name = commit.authorName || commit.member.name || "Unknown";
    const existing = contributorMap.get(name);
    if (existing) {
      existing.commitCount += 1;
    } else {
      contributorMap.set(name, { name, commitCount: 1 });
    }
  }

  const contributors = Array.from(contributorMap.values()).sort(
    (a, b) => b.commitCount - a.commitCount
  );

  return {
    teamId: team.id,
    teamName: team.name,
    since: options.since,
    until: options.until,
    totalCommits: commits.length,
    contributors,
    topContributor: contributors[0] ?? null,
  };
}

/**
 * Escapes a string for safe inclusion in HTML.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Renders a digest as a simple, styled HTML email body.
 */
export function renderDigestHtml(digest: TeamDigest): string {
  const since = digest.since.toLocaleDateString();
  const until = digest.until.toLocaleDateString();

  const contributorRows =
    digest.contributors.length > 0
      ? digest.contributors
          .map(
            (c, index) =>
              `<tr>
                <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${index + 1}. ${escapeHtml(
                c.name
              )}</td>
                <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:center;">${c.commitCount}</td>
              </tr>`
          )
          .join("")
      : `<tr><td colspan="2" style="padding:12px;text-align:center;color:#6b7280;">No commits in this period.</td></tr>`;

  const topContributorBlock = digest.topContributor
    ? `<p style="margin:0 0 4px;font-size:15px;color:#111827;">
        🏆 Top contributor: <strong>${escapeHtml(
          digest.topContributor.name
        )}</strong> with ${digest.topContributor.commitCount} commit${
        digest.topContributor.commitCount === 1 ? "" : "s"
      }.
      </p>`
    : "";

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>
      <body style="margin:0;padding:0;background-color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f3f4f6;padding:24px 0;">
          <tr>
            <td align="center">
              <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                <tr>
                  <td style="background-color:#111827;padding:24px 32px;">
                    <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:600;">Weekly Digest: ${escapeHtml(
                      digest.teamName
                    )}</h1>
                    <p style="margin:4px 0 0;color:#9ca3af;font-size:13px;">${since} – ${until}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:24px 32px;">
                    <div style="background-color:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:16px;margin-bottom:24px;">
                      <p style="margin:0 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:0.05em;color:#6b7280;">Team Velocity</p>
                      <p style="margin:0;font-size:32px;font-weight:700;color:#111827;">${digest.totalCommits}</p>
                      <p style="margin:0;font-size:14px;color:#6b7280;">total commits</p>
                    </div>
                    ${topContributorBlock}
                    <h2 style="margin:24px 0 12px;font-size:16px;color:#111827;">Top Contributors</h2>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
                      <thead>
                        <tr style="background-color:#f9fafb;">
                          <th style="padding:8px 12px;text-align:left;font-size:12px;text-transform:uppercase;letter-spacing:0.05em;color:#6b7280;">Contributor</th>
                          <th style="padding:8px 12px;text-align:center;font-size:12px;text-transform:uppercase;letter-spacing:0.05em;color:#6b7280;">Commits</th>
                        </tr>
                      </thead>
                      <tbody>${contributorRows}</tbody>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 32px;background-color:#f9fafb;border-top:1px solid #e5e7eb;">
                    <p style="margin:0;font-size:12px;color:#9ca3af;">Generated automatically by your team dashboard.</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}
