/**
 * Strip characters that break PostgREST `.or()` filter grammar or inject extra
 * filter terms (commas, parentheses, quotes, backslashes) from user search input.
 */
export function sanitizeSearchTerm(raw: string): string {
  return raw
    .replace(/[,()"'\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Build a comma-separated PostgREST `or` filter that matches any of the supplied
 * columns with ILIKE. Returns null when the sanitized term is empty.
 */
export function buildIlikeOrFilter(
  columns: string[],
  raw: string
): string | null {
  const term = sanitizeSearchTerm(raw);
  if (!term) return null;
  return columns.map((column) => `${column}.ilike.%${term}%`).join(",");
}
