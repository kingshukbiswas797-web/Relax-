import { describe, expect, it } from "vitest";
import {
  sanitizeMultilineText,
  sanitizePhone,
  sanitizeSafeUrl,
  sanitizeText,
  slugify,
} from "@/lib/sanitize";

describe("sanitizeText", () => {
  it("strips HTML/script tag delimiters and normalizes whitespace", () => {
    const dirty = "  <script>alert('xss')</script>   Hello   <b>World</b>  ";
    const clean = sanitizeText(dirty);
    expect(clean).not.toContain("<");
    expect(clean).not.toContain(">");
    expect(clean).toBe("scriptalert('xss')/script Hello bWorld/b");
  });

  it("strips null bytes and C0 control characters", () => {
    const dirty = "Guest\u0000Name\u0007\u001B\u007FHere\nNext";
    expect(sanitizeText(dirty)).toBe("Guest Name Here Next");
  });

  it("truncates output to maxLen", () => {
    const long = "a".repeat(250);
    expect(sanitizeText(long, 100)).toHaveLength(100);
  });
});

describe("sanitizeMultilineText", () => {
  it("preserves single and paragraph newlines while normalizing CRLF", () => {
    const input = "Line one\r\nLine two\r\n\r\n\r\n\r\nLine three";
    expect(sanitizeMultilineText(input)).toBe("Line one\nLine two\n\nLine three");
  });

  it("strips null bytes, disallowed C0 controls, and angle brackets while keeping newlines", () => {
    const input = "Note:\u0000\u0007\n<img src=x onerror=alert(1)>";
    const clean = sanitizeMultilineText(input);
    expect(clean).toBe("Note:\nimg src=x onerror=alert(1)");
    expect(clean).toContain("\n");
    expect(clean).not.toContain("\u0000");
    expect(clean).not.toContain("<");
    expect(clean).not.toContain(">");
  });

  it("respects maxLen limit", () => {
    expect(sanitizeMultilineText("x".repeat(50), 20)).toHaveLength(20);
  });
});

describe("sanitizePhone", () => {
  it("normalizes valid +91 and 10-to-15 digit phone numbers", () => {
    expect(sanitizePhone("9876543210")).toBe("9876543210");
    expect(sanitizePhone(" +91 98765-43210 ")).toBe("+919876543210");
    expect(sanitizePhone("+91 (987) 654.3210")).toBe("+919876543210");
    expect(sanitizePhone("+14155552671")).toBe("+14155552671");
    expect(sanitizePhone("123456789012345")).toBe("123456789012345");
  });

  it("rejects invalid, too-short, too-long, or non-numeric inputs", () => {
    expect(sanitizePhone("")).toBeNull();
    expect(sanitizePhone("123456789")).toBeNull(); // 9 digits
    expect(sanitizePhone("1234567890123456")).toBeNull(); // 16 digits
    expect(sanitizePhone("98765abc10")).toBeNull();
    expect(sanitizePhone("91+9876543210")).toBeNull();
    expect(sanitizePhone("++919876543210")).toBeNull();
  });
});

describe("sanitizeSafeUrl", () => {
  it("allows https, http, and root-relative paths", () => {
    expect(sanitizeSafeUrl("https://res.cloudinary.com/demo/image/upload/sample.jpg")).toBe(
      "https://res.cloudinary.com/demo/image/upload/sample.jpg"
    );
    expect(sanitizeSafeUrl("http://localhost:3000/menu")).toBe("http://localhost:3000/menu");
    expect(sanitizeSafeUrl("/placeholders/hero.svg")).toBe("/placeholders/hero.svg");
    expect(sanitizeSafeUrl("/api/uploads/550e8400-e29b-41d4-a716-446655440000.jpg")).toBe(
      "/api/uploads/550e8400-e29b-41d4-a716-446655440000.jpg"
    );
  });

  it("blocks javascript:, data:, vbscript:, protocol-relative, and malformed URLs", () => {
    expect(sanitizeSafeUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeSafeUrl("  JaVaScRiPt:alert(document.cookie)")).toBeNull();
    expect(sanitizeSafeUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(sanitizeSafeUrl("vbscript:msgbox(1)")).toBeNull();
    expect(sanitizeSafeUrl("ftp://example.com/file")).toBeNull();
    expect(sanitizeSafeUrl("//evil.example.com/phish")).toBeNull();
    expect(sanitizeSafeUrl("/\\evil.example.com")).toBeNull();
    expect(sanitizeSafeUrl("   ")).toBeNull();
    expect(sanitizeSafeUrl("not a url")).toBeNull();
  });
});

describe("slugify", () => {
  it("creates clean URL-safe slugs with fallback", () => {
    expect(slugify("Special Mutton Biryani!")).toBe("special-mutton-biryani");
    expect(slugify("  AC Dining 1 & 2  ")).toBe("ac-dining-1-2");
    expect(slugify("!!!")).toBe("item");
    expect(slugify("a".repeat(100), 20)).toHaveLength(20);
  });
});
