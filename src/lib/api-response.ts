import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { logger } from "./logger";

export interface ApiSuccessBody<T> {
  ok: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorBody {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: string, message: string, status = 400, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function apiOk<T>(
  data: T,
  meta?: Record<string, unknown>,
  status = 200,
  headers?: HeadersInit
): NextResponse<ApiSuccessBody<T>> {
  return NextResponse.json(
    {
      ok: true,
      data,
      ...(meta ? { meta } : {}),
    },
    { status, headers }
  );
}

export function apiError(
  code: string,
  message: string,
  status = 400,
  details?: unknown,
  headers?: HeadersInit
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    {
      ok: false,
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status, headers }
  );
}

export function handleApiError(err: unknown): NextResponse<ApiErrorBody> {
  if (err instanceof AppError) {
    return apiError(err.code, err.message, err.status, err.details);
  }

  if (err instanceof ZodError) {
    const fieldErrors = err.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    return apiError("VALIDATION_ERROR", "Invalid request data", 400, fieldErrors);
  }

  if (err && typeof err === "object" && "code" in err) {
    const prismaCode = String((err as { code?: unknown }).code);
    if (prismaCode === "P2002") {
      return apiError("CONFLICT", "A record with this unique value already exists", 409);
    }
    if (prismaCode === "P2025") {
      return apiError("NOT_FOUND", "Requested record was not found", 404);
    }
    if (prismaCode === "P2003") {
      return apiError("CONFLICT", "Cannot complete operation due to related records", 409);
    }
  }

  logger.error("Unhandled API error", {
    error: err instanceof Error ? err.message : String(err),
  });
  return apiError("INTERNAL_ERROR", "An unexpected server error occurred", 500);
}
