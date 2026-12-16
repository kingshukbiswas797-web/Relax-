const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const HTML_TAG_OR_UNCLOSED_RE = /<[^>]*>?/g;
const DANGEROUS_SCHEME_RE = /(?:javascript|vbscript|data)\s*:/gi;
const MAX_SANITIZE_PASSES = 16;

export function sanitizeText(
  input: string,
  options: { multiline?: boolean } = {}
): string {
  let cleaned = input.replace(/\r\n?/g, "\n").replace(CONTROL_CHARS_RE, "");

  for (let pass = 0; pass < MAX_SANITIZE_PASSES; pass++) {
    const next = cleaned
      .replace(HTML_TAG_OR_UNCLOSED_RE, "")
      .replace(DANGEROUS_SCHEME_RE, "");
    if (next === cleaned) {
      break;
    }
    cleaned = next;
  }

  if (options.multiline) {
    return cleaned
      .split("\n")
      .map((line) => line.replace(/[^\S\n]+/g, " ").trim())
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  return cleaned.replace(/\s+/g, " ").trim();
}

export function sanitizeNullableText(
  input: string | null | undefined,
  options: { multiline?: boolean } = {}
): string | null {
  if (input === null || input === undefined) return null;
  const cleaned = sanitizeText(input, options);
  return cleaned.length > 0 ? cleaned : null;
}

export function sanitizeStringArray(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const item of values) {
    const text = sanitizeText(item);
    if (text.length > 0 && !seen.has(text)) {
      seen.add(text);
      cleaned.push(text);
    }
  }

  return cleaned;
}

export function sanitizeUrl(raw: string | null | undefined): string | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = raw.replace(CONTROL_CHARS_RE, "").trim();
  if (!trimmed) return null;

  // Reject protocol-relative URLs (//evil.com, /\evil.com, \\evil.com, ///evil.com)
  if (/^[/\\]{2,}/.test(trimmed) || /^\/+\\/.test(trimmed) || trimmed.startsWith("\\")) {
    return null;
  }

  const normalizedForCheck = trimmed.replace(/\s+/g, "").toLowerCase();
  if (
    normalizedForCheck.startsWith("javascript:") ||
    normalizedForCheck.startsWith("vbscript:") ||
    normalizedForCheck.startsWith("data:") ||
    normalizedForCheck.startsWith("file:")
  ) {
    return null;
  }

  // Allow safe relative paths
  if (trimmed.startsWith("/")) {
    if (/[<>\\]/.test(trimmed)) return null;
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizePhoneForDedupe(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export function normalizeEmail(email: string | null | undefined): string {
  if (!email) return "";
  return sanitizeText(email).toLowerCase();
}

export function slugify(input: string): string {
  return sanitizeText(input)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}
