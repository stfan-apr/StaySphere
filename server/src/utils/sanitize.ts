/** Sanitizes untrusted string payloads to strip script tags and inline event handlers. */
export function sanitizeString(value: string): string {
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .trim();
}

export function sanitizeInput<T>(input: T): T {
  if (typeof input === 'string') {
    return sanitizeString(input) as T;
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeInput(item)) as T;
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input)) {
      out[k] = sanitizeInput(v);
    }
    return out as T;
  }
  return input;
}
