const SENSITIVE_KEY_PATTERN =
  /(password|passwordHash|secret|token|cookie|authorization|apiSecret|databaseUrl|database_url|cloudinary_api_secret|auth_secret)/i;

function redactValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[Truncated]";
  if (value === null || value === undefined) return value;

  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      ...(process.env.NODE_ENV !== "production" && value.stack
        ? { stack: value.stack.split("\n").slice(0, 6).join("\n") }
        : {}),
    };
  }

  if (Array.isArray(value)) {
    return value.slice(0, 25).map((item) => redactValue(item, depth + 1));
  }

  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = redactValue(v, depth + 1);
      }
    }
    return out;
  }

  if (typeof value === "string" && value.startsWith("postgresql://")) {
    return "[REDACTED_DATABASE_URL]";
  }

  return value;
}

type LogLevel = "debug" | "info" | "warn" | "error";

function emitLog(level: LogLevel, message: string, meta?: Record<string, unknown>) {
  if (level === "debug" && process.env.NODE_ENV === "production") {
    return;
  }

  const payload = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(meta ? { meta: redactValue(meta) } : {}),
  };

  const line = JSON.stringify(payload);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export const logger = {
  debug(message: string, meta?: Record<string, unknown>) {
    emitLog("debug", message, meta);
  },
  info(message: string, meta?: Record<string, unknown>) {
    emitLog("info", message, meta);
  },
  warn(message: string, meta?: Record<string, unknown>) {
    emitLog("warn", message, meta);
  },
  error(message: string, meta?: Record<string, unknown>) {
    emitLog("error", message, meta);
  },
};
