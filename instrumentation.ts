/**
 * Next.js instrumentation hook.
 *
 * This module is loaded once when the server starts and is the recommended
 * place to register global process-level handlers (uncaught exceptions and
 * unhandled promise rejections) so they can be logged consistently via the
 * project's structured logger.
 *
 * See: https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 */
import { createLogger } from "./src/lib/logger";

const logger = createLogger("process");

/**
 * Register global error handlers. Runs once when the instrumentation module
 * is loaded by the Next.js runtime.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    installGlobalErrorHandlers();
  }
}

function installGlobalErrorHandlers(): void {
  // Uncaught exceptions: log the error and exit with a non-zero code so the
  // process manager can restart the server in a clean state.
  process.on("uncaughtException", (error) => {
    logger.error("Uncaught exception", {
      name: error?.name,
      message: error?.message,
      stack: error?.stack,
    });
    // Give the logger a tick to flush before exiting.
    setImmediate(() => {
      process.exit(1);
    });
  });

  // Unhandled promise rejections: log them. In Node 15+ an unhandled rejection
  // will crash the process by default, so we log it here to aid debugging.
  process.on("unhandledRejection", (reason, promise) => {
    const error =
      reason instanceof Error
        ? reason
        : new Error(typeof reason === "string" ? reason : "Unhandled rejection");
    logger.error("Unhandled promise rejection", {
      name: error.name,
      message: error.message,
      stack: error.stack,
    });
  });
}
