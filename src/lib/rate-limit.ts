// Best-effort in-memory rate limiter. State is per warm serverless instance,
// not distributed — good enough to blunt casual abuse, not a hard guarantee.
// For real scale, replace with an Upstash/Redis-backed limiter.

const WINDOW_MS = 60_000;
const hits = new Map<string, { count: number; windowStart: number }>();

export function isRateLimited(key: string, limit: number): boolean {
  const now = Date.now();
  const entry = hits.get(key);

  if (!entry || now - entry.windowStart > WINDOW_MS) {
    hits.set(key, { count: 1, windowStart: now });
    return false;
  }

  entry.count += 1;
  return entry.count > limit;
}
