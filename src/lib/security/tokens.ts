import { createHash, randomBytes } from "node:crypto";

/**
 * Generates a high-entropy URL-safe portal token and its SHA-256 hash.
 * Only the SHA-256 hash is stored in documents.public_token_hash.
 */
export function generatePortalToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashPortalToken(token),
  };
}

export function hashPortalToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
