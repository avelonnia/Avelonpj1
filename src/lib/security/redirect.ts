/**
 * Prevents open-redirect vulnerabilities by allowing only relative internal paths.
 */
export function sanitizeNextPath(
  nextParam: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!nextParam) return fallback;
  const trimmed = nextParam.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("://")
  ) {
    return fallback;
  }
  return trimmed;
}
