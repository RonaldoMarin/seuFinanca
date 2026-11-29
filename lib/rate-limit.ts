type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/** Rate limit em memória: 5 tentativas por janela de 10 minutos por chave. */
export function checkRateLimit(
  key: string,
  now: number = Date.now(),
  limit = 5,
  windowMs = 10 * 60 * 1000,
): boolean {
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

export function resetRateLimits(): void {
  buckets.clear();
}
