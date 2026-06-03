/**
 * Centralized configuration loader.
 *
 * Reads environment variables with safe defaults so the app boots without
 * requiring every credential up front. External credentials (GitHub tokens,
 * SMTP) are lazy-loaded by their respective modules.
 */
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_NAME: z.string().default("DevSync"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  /** Path to the SQLite database file. */
  DATABASE_PATH: z.string().default("./data/devsync.db"),
  /** GitHub personal access token (optional; lazy-loaded). */
  GITHUB_TOKEN: z.string().optional(),
  GITHUB_API_URL: z.string().url().default("https://api.github.com"),
  /** SMTP settings for digest emails (optional; lazy-loaded). */
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().email().default("digests@devsync.local"),
  /** Secret used to sign tokens (dev default only). */
  AUTH_SECRET: z.string().min(8).default("dev-only-insecure-secret-change-me"),
});

export type AppConfig = z.infer<typeof envSchema>;

let cached: AppConfig | null = null;

/**
 * Load and validate configuration once, caching the result.
 * Throws a descriptive error if required env vars are invalid.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  if (cached) {
    return cached;
  }
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  cached = parsed.data;
  return cached;
}

/** Get the cached config, loading it if necessary. */
export function getConfig(): AppConfig {
  return loadConfig();
}