export type AllowedMimeType =
  | "image/png"
  | "image/jpeg"
  | "image/webp"
  | "application/pdf";

export interface FileValidationResult {
  valid: boolean;
  detectedMime?: AllowedMimeType;
  extension?: "png" | "jpg" | "webp" | "pdf";
  error?: string;
}

const MAX_BYTES_BY_BUCKET: Record<"org-assets" | "private-docs", number> = {
  "org-assets": 2 * 1024 * 1024, // 2 MB
  "private-docs": 10 * 1024 * 1024, // 10 MB
};

const ALLOWED_MIMES_BY_BUCKET: Record<
  "org-assets" | "private-docs",
  AllowedMimeType[]
> = {
  "org-assets": ["image/png", "image/jpeg", "image/webp"],
  "private-docs": ["application/pdf", "image/png", "image/jpeg"],
};

/**
 * Validates file buffer against magic bytes (never trusts client MIME or filename).
 */
export function detectMimeFromMagicBytes(
  bytes: Uint8Array
): { mime: AllowedMimeType; ext: "png" | "jpg" | "webp" | "pdf" } | null {
  if (bytes.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: "image/webp", ext: "webp" };
  }

  // PDF: "%PDF-"
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return { mime: "application/pdf", ext: "pdf" };
  }

  return null;
}

export function validateUploadedFile(
  bytes: Uint8Array,
  bucket: "org-assets" | "private-docs"
): FileValidationResult {
  if (bytes.byteLength === 0) {
    return { valid: false, error: "Empty file" };
  }

  const maxBytes = MAX_BYTES_BY_BUCKET[bucket];
  if (bytes.byteLength > maxBytes) {
    return {
      valid: false,
      error: `File exceeds maximum allowed size (${Math.round(maxBytes / (1024 * 1024))} MB)`,
    };
  }

  const detected = detectMimeFromMagicBytes(bytes);
  if (!detected) {
    return {
      valid: false,
      error: "Unsupported file signature (allowed: PNG, JPEG, WebP, PDF)",
    };
  }

  if (!ALLOWED_MIMES_BY_BUCKET[bucket].includes(detected.mime)) {
    return {
      valid: false,
      error: `File type ${detected.mime} is not allowed in bucket ${bucket}`,
    };
  }

  return {
    valid: true,
    detectedMime: detected.mime,
    extension: detected.ext,
  };
}
