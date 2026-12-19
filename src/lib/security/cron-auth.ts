import { timingSafeEqual } from "node:crypto";

/**
 * Verifies Authorization: Bearer <CRON_SECRET> in constant time.
 */
export function verifyCronBearer(
  authorizationHeader: string | null,
  expectedSecret: string | undefined
): boolean {
  if (!authorizationHeader || !expectedSecret || expectedSecret.length < 32) {
    return false;
  }
  const expectedHeader = `Bearer ${expectedSecret}`;
  const a = Buffer.from(authorizationHeader, "utf8");
  const b = Buffer.from(expectedHeader, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}
