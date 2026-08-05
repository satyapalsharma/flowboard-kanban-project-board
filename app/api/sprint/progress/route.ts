import { NextResponse } from "next/server";
import { getCurrentSprintProgress } from "../../../../lib/sprint";
import { handleApiError } from "../../../../src/lib/api";

export const dynamic = "force-dynamic";

/**
 * GET /api/sprint/progress
 *
 * Returns the current sprint's progress based on work items whose
 * [sprintStartDate, sprintEndDate] window contains today's date.
 *
 * Response: { total, completed, remaining, percentComplete }
 */
export async function GET(): Promise<NextResponse> {
  try {
    const progress = await getCurrentSprintProgress();
    return NextResponse.json(progress);
  } catch (error) {
    return handleApiError(error);
  }
}
