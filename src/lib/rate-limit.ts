import "server-only";

/**
 * A small in-memory rate limiter for the app's own API routes.
 *
 * It is per-process, which is enough to blunt bursts of abuse against a single
 * deployment. better-auth has its own limiter for the auth endpoints.
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export class RateLimitError extends Error {
  constructor(message: string, public readonly retryAfterSeconds: number) {
    super(message);
    this.name = "RateLimitError";
  }
}

/** Removes expired buckets so the map cannot grow without bound. */
function sweep(now: number): void {
  if (buckets.size < 5000) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Charges one request against `key` and throws when the limit is exceeded.
 */
export function assertRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  message = "Too many requests. Please wait a moment and try again.",
): void {
  const now = Date.now();
  sweep(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    throw new RateLimitError(message, retryAfterSeconds);
  }
}

/**
 * The caller identity for rate limiting: the user id when there is one,
 * otherwise the request IP.
 */
export function rateLimitKey(request: Request, userId?: string | null): string {
  if (userId) return `user:${userId}`;
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  return `ip:${ip}`;
}
