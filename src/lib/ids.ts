/**
 * Identifier helpers.
 *
 * Uses the Node crypto module to generate UUID v4 identifiers and random
 * tokens. No external dependency required.
 */
import { randomUUID, randomBytes } from "node:crypto";

/** Generate a new UUID v4 string. */
export function newId(): string {
  return randomUUID();
}

/** Generate a URL-safe random token of the given byte length. */
export function newToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/** Generate a short, human-friendly slug from a name. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}