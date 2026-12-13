const C0_SINGLE_LINE_REGEX = /[\u0000-\u001F\u007F]/g;
const C0_MULTILINE_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizeText(input: string, maxLen = 500): string {
  const cleaned = input
    .replace(C0_SINGLE_LINE_REGEX, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.slice(0, maxLen);
}

export function sanitizeMultilineText(input: string, maxLen = 2000): string {
  const cleaned = input
    .replace(/\r\n?/g, "\n")
    .replace(C0_MULTILINE_REGEX, "")
    .replace(/[<>]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return cleaned.slice(0, maxLen);
}

export function sanitizePhone(input: string): string | null {
  const stripped = input
    .replace(C0_SINGLE_LINE_REGEX, "")
    .trim()
    .replace(/[\s\-().]/g, "");

  if (!/^\+?\d{10,15}$/.test(stripped)) {
    return null;
  }

  return stripped;
}

export function sanitizeSafeUrl(input: string): string | null {
  const trimmed = input.replace(C0_SINGLE_LINE_REGEX, "").trim();
  if (!trimmed) return null;

  // Allow root-relative URLs (e.g. /placeholders/hero.svg, /api/uploads/...)
  // Disallow protocol-relative URLs like //evil.com
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.includes("\\")) {
      return null;
    }
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function slugify(input: string, maxLen = 80): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base.slice(0, maxLen) || "item";
}
