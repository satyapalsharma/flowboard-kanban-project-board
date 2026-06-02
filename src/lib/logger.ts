/**
 * Minimal structured logger.
 *
 * Logs JSON lines to stdout/stderr with a level, timestamp, and message so
 * they can be parsed by any log aggregator. The level is controlled by the
 * LOG_LEVEL environment variable (defaults to "info").
 */

const LEVELS = ["debug", "info", "warn", "error"] as const;
export type LogLevel = (typeof LEVELS)[number];

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function resolveLevel(): LogLevel {
  const raw = process.env.LOG_LEVEL?.toLowerCase();
  return (LEVELS as readonly string[]).includes(raw ?? "") ? (raw as LogLevel) : "info";
}

const currentLevel = resolveLevel();

function write(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
  if (LEVEL_ORDER[level] < LEVEL_ORDER[currentLevel]) {
    return;
  }
  const entry = {
    level,
    timestamp: new Date().toISOString(),
    message,
    ...(meta ? { meta } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === "error") {
    process.stderr.write(line + "\n");
  } else {
    process.stdout.write(line + "\n");
  }
}

/**
 * A namespaced logger. Create one per module with `createLogger("velocity")`
 * so log lines can be traced back to their source.
 */
export interface Logger {
  debug(message: string, meta?: Record<string, unknown>): void;
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}

export function createLogger(namespace: string): Logger {
  return {
    debug: (message, meta) => write("debug", `[${namespace}] ${message}`, meta),
    info: (message, meta) => write("info", `[${namespace}] ${message}`, meta),
    warn: (message, meta) => write("warn", `[${namespace}] ${message}`, meta),
    error: (message, meta) => write("error", `[${namespace}] ${message}`, meta),
  };
}

/** Default application logger. */
export const logger = createLogger("app");