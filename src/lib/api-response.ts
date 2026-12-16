import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { logger } from "@/lib/logger";

export type ApiMeta = {
  page?: number;
  pageSize?: number;
  total?: number;
  totalPages?: number;
  [key: string]: unknown;
};

export type ApiSuccessEnvelope<T> = {
  success: true;
  data: T;
  meta?: ApiMeta;
};

export type ApiErrorEnvelope = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly headers?: Record<string, string>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
    headers?: Record<string, string>
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.headers = headers;
  }
}

export function ok<T>(data: T, meta?: ApiMeta, init?: ResponseInit) {
  const body: ApiSuccessEnvelope<T> = meta ? { success: true, data, meta } : { success: true, data };
  return NextResponse.json(body, { status: 200, ...init });
}

export function created<T>(data: T, meta?: ApiMeta, init?: ResponseInit) {
  const body: ApiSuccessEnvelope<T> = meta ? { success: true, data, meta } : { success: true, data };
  return NextResponse.json(body, { status: 201, ...init });
}

export function fail(
  status: number,
  code: string,
  message: string,
  details?: unknown,
  headers?: Record<string, string>
) {
  const body: ApiErrorEnvelope = {
    success: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  };
  return NextResponse.json(body, { status, headers });
}

export function badRequest(message: string, details?: unknown, code = "VALIDATION_ERROR") {
  return fail(400, code, message, details);
}

export function unauthorized(message = "Authentication required", code = "UNAUTHORIZED") {
  return fail(401, code, message);
}

export function forbidden(message = "You do not have permission to perform this action", code = "FORBIDDEN") {
  return fail(403, code, message);
}

export function notFound(message = "Requested resource was not found", code = "NOT_FOUND") {
  return fail(404, code, message);
}

export function conflict(message: string, details?: unknown, code = "CONFLICT") {
  return fail(409, code, message, details);
}

export function payloadTooLarge(message = "Uploaded file exceeds the maximum allowed size") {
  return fail(413, "PAYLOAD_TOO_LARGE", message);
}

export function unsupportedMediaType(message = "Unsupported file format") {
  return fail(415, "UNSUPPORTED_MEDIA_TYPE", message);
}

export function rateLimited(retryAfterSeconds: number, message = "Too many requests. Please try again later.") {
  const retry = Math.max(1, Math.ceil(retryAfterSeconds));
  return fail(
    429,
    "RATE_LIMITED",
    message,
    { retryAfterSeconds: retry },
    { "Retry-After": String(retry) }
  );
}

export function internalError(message = "An unexpected server error occurred") {
  return fail(500, "INTERNAL_ERROR", message);
}

export function formatZodError(error: ZodError): Array<{ path: string; message: string }> {
  return error.issues.map((issue) => ({
    path: issue.path.join(".") || "root",
    message: issue.message,
  }));
}

export function handleRouteError(error: unknown, context?: string) {
  if (error instanceof AppError) {
    return fail(error.status, error.code, error.message, error.details, error.headers);
  }

  if (error instanceof ZodError) {
    return badRequest("Invalid request payload", formatZodError(error), "VALIDATION_ERROR");
  }

  if (error instanceof SyntaxError) {
    return badRequest("Malformed JSON request body", undefined, "INVALID_JSON");
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return conflict("A record with a conflicting unique value already exists", undefined, "CONFLICT");
    }
    if (error.code === "P2025") {
      return notFound("Requested record was not found");
    }
    if (error.code === "P2003") {
      return conflict("Cannot complete operation due to related records", undefined, "CONFLICT");
    }
  }

  logger.error(context ? `Unhandled error in ${context}` : "Unhandled API route error", {
    error,
  });
  return internalError();
}
