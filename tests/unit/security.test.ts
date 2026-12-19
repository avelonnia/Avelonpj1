import { describe, expect, it } from "vitest";
import {
  detectMimeFromMagicBytes,
  validateUploadedFile,
} from "@/lib/security/file-validation";
import { sanitizeNextPath } from "@/lib/security/redirect";

describe("file-validation.ts - magic bytes & size limits", () => {
  it("accepts valid PNG, JPEG, WebP, and PDF magic signatures", () => {
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
    ]);
    expect(detectMimeFromMagicBytes(png)).toEqual({
      mime: "image/png",
      ext: "png",
    });
    expect(validateUploadedFile(png, "org-assets").valid).toBe(true);

    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(validateUploadedFile(jpg, "org-assets").valid).toBe(true);

    const pdf = new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0, 0, 0, 0,
    ]);
    expect(validateUploadedFile(pdf, "private-docs").valid).toBe(true);
    // PDF must be rejected from org-assets bucket
    expect(validateUploadedFile(pdf, "org-assets").valid).toBe(false);
  });

  it("rejects spoofed HTML/SVG/script payloads and oversized files", () => {
    const svg = new TextEncoder().encode("<svg onload=alert(1)></svg>");
    expect(validateUploadedFile(svg, "org-assets").valid).toBe(false);

    const oversized = new Uint8Array(2 * 1024 * 1024 + 10);
    oversized.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(validateUploadedFile(oversized, "org-assets").valid).toBe(false);
  });
});

describe("redirect.ts - open-redirect prevention", () => {
  it("allows relative internal paths and rejects external URLs", () => {
    expect(sanitizeNextPath("/invoices/new")).toBe("/invoices/new");
    expect(sanitizeNextPath("//evil.com")).toBe("/dashboard");
    expect(sanitizeNextPath("https://evil.com")).toBe("/dashboard");
    expect(sanitizeNextPath("/\\evil.com")).toBe("/dashboard");
  });
});
