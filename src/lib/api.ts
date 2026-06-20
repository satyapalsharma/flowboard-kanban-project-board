import { NextResponse } from "next/server";
import { AppError, toAppError } from "./errors";

const STATUS_BY_NAME: Record<string, number> = {
  BadRequestError: 400,
  UnauthorizedError: 401,
  ForbiddenError: 403,
  NotFoundError: 404,
  ConflictError: 409,
  ValidationError: 422,
  RateLimitError: 429,
  InternalServerError: 500,
};

/**
 * Converts any thrown error to a standard JSON API error response.
 */
export function handleApiError(error: unknown): NextResponse {
  const appError = toAppError(error);
  const name = appError.constructor.name;
  const status = STATUS_BY_NAME[name] ?? 500;
  const message =
    status >= 500 && name !== "InternalServerError"
      ? "Internal server error"
      : appError.message;
  return NextResponse.json(
    { error: { code: name.replace("Error", ""), message } },
    { status }
  );
}
