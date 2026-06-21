import { ZodError } from "zod";
import {
  ForbiddenError,
  NotFoundError,
  RateLimitError,
  StorageError,
  ValidationError,
} from "@/lib/errors";
import { logger } from "@/lib/logger";

export function handleError(err: unknown): Response {
  if (err instanceof ZodError) {
    logger.warn("validation_error", { issues: err.issues });
    return Response.json(
      { error: "Validation failed", details: err.issues },
      { status: 400 },
    );
  }

  if (err instanceof ValidationError) {
    return Response.json({ error: err.message }, { status: 400 });
  }

  if (err instanceof NotFoundError) {
    return Response.json({ error: err.message }, { status: 404 });
  }

  if (err instanceof ForbiddenError) {
    return Response.json({ error: err.message }, { status: 403 });
  }

  if (err instanceof RateLimitError) {
    logger.warn("rate_limit_exceeded", { message: err.message });
    return Response.json(
      { error: err.message },
      {
        status: 429,
        headers: { "Retry-After": "60" },
      },
    );
  }

  if (err instanceof StorageError) {
    logger.warn("storage_error", { message: err.message });
    return Response.json({ error: err.message }, { status: 503 });
  }

  logger.error("unhandled_error", {
    message: err instanceof Error ? err.message : "Unknown error",
    stack: err instanceof Error ? err.stack : undefined,
  });

  return Response.json({ error: "Internal server error" }, { status: 500 });
}
