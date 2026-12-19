import { isIP } from "node:net";

/**
 * In-memory sliding-window rate limiter for single-instance Node runtimes (DEMO ONLY).
 *
 * IMPORTANT DEPLOYMENT LIMITATIONS:
 * - State lives in process memory; counters reset on server restarts / cold starts.
 * - Does NOT synchronize across multiple Node instances or serverless function replicas.
 * - For distributed production protection, replace this backing store with Redis (e.g. Upstash).
 *
 * TRUSTED PROXY ASSUMPTIONS FOR CLIENT IP RESOLUTION:
 * 1. Vercel (`VERCEL === "1"`): Vercel's edge overwrites `x-vercel-forwarded-for` (and `x-real-ip`)
 *    at the edge so external clients cannot spoof it. We read `x-vercel-forwarded-for` first.
 * 2. Explicit Reverse Proxy (`TRUST_PROXY === "true"`): Only when explicitly enabled by the
 *    operator, we parse `x-forwarded-for` from the RIGHT using `TRUSTED_PROXY_HOPS` (default 1)
 *    so client-prepended leftmost entries are ignored, falling back to `x-real-ip`.
 * 3. Local Dev / Untrusted Proxy (default): Request forwarding headers (`X-Forwarded-For`,
 *    `X-Real-Ip`) are NEVER trusted; all unauthenticated header variations collapse into a
 *    single `"untrusted-local"` bucket so spoofed headers cannot create new IP identities.
 */

export const MAX_RATE_LIMIT_KEYS = 5000;
const MAX_KEY_LENGTH = 300;
const PRUNE_INTERVAL_MS = 30_000;

interface BucketEntry {
  timestamps: number[];
  windowMs: number;
}

const store = new Map<string, BucketEntry>();
let lastPrune = Date.now();

function normalizeKey(rawKey: string): string {
  return rawKey.slice(0, MAX_KEY_LENGTH);
}

function pruneExpired(now: number, force = false) {
  if (!force && now - lastPrune < PRUNE_INTERVAL_MS) return;
  lastPrune = now;

  for (const [key, entry] of store.entries()) {
    const fresh = entry.timestamps.filter((t) => now - t < entry.windowMs);
    if (fresh.length === 0) {
      store.delete(key);
    } else {
      entry.timestamps = fresh;
    }
  }
}

function ensureCapacityForNewKey(key: string, now: number) {
  if (store.has(key) || store.size < MAX_RATE_LIMIT_KEYS) return;

  pruneExpired(now, true);

  // If still at capacity under active key-flooding, evict oldest entries (FIFO/LRU order)
  while (store.size >= MAX_RATE_LIMIT_KEYS) {
    const oldestKey = store.keys().next().value;
    if (oldestKey === undefined) break;
    store.delete(oldestKey);
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Checks whether a key is currently blocked WITHOUT recording a new hit.
 * Useful for checking failed-login lockouts before verifying credentials.
 */
export function isRateLimited(
  rawKey: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const key = normalizeKey(rawKey);
  const now = Date.now();
  const existing = store.get(key);
  if (!existing) {
    return { allowed: true, remaining: limit, retryAfterSeconds: 0 };
  }

  const validTimestamps = existing.timestamps.filter((t) => now - t < windowMs);
  if (validTimestamps.length === 0) {
    store.delete(key);
    return { allowed: true, remaining: limit, retryAfterSeconds: 0 };
  }

  existing.timestamps = validTimestamps;
  if (validTimestamps.length >= limit) {
    const oldest = validTimestamps[0] ?? now;
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((windowMs - (now - oldest)) / 1000)
      ),
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - validTimestamps.length),
    retryAfterSeconds: 0,
  };
}

/**
 * Records a hit in the sliding window and returns whether the request is allowed.
 */
export function checkRateLimit(
  rawKey: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const key = normalizeKey(rawKey);
  const now = Date.now();
  pruneExpired(now);
  ensureCapacityForNewKey(key, now);

  const existing = store.get(key);
  const validTimestamps = existing
    ? existing.timestamps.filter((t) => now - t < windowMs)
    : [];

  if (validTimestamps.length >= limit) {
    const oldest = validTimestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (now - oldest)) / 1000)
    );
    // Refresh insertion order for LRU eviction behavior
    store.delete(key);
    store.set(key, { timestamps: validTimestamps, windowMs });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  validTimestamps.push(now);
  store.delete(key);
  store.set(key, { timestamps: validTimestamps, windowMs });

  return {
    allowed: true,
    remaining: Math.max(0, limit - validTimestamps.length),
    retryAfterSeconds: 0,
  };
}

/**
 * Clears a rate-limit bucket (e.g., clearing failed login attempts on success).
 */
export function resetRateLimit(rawKey: string): void {
  store.delete(normalizeKey(rawKey));
}

export function getRateLimitStoreSize(): number {
  return store.size;
}

export function clearRateLimitStore(): void {
  store.clear();
}

export type HeaderLike =
  | Headers
  | Record<string, string | string[] | undefined>
  | undefined;

function readHeader(headers: HeaderLike, name: string): string | undefined {
  if (!headers) return undefined;
  if (typeof (headers as Headers).get === "function") {
    return (headers as Headers).get(name) ?? undefined;
  }
  const record = headers as Record<string, string | string[] | undefined>;
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(record)) {
    if (k.toLowerCase() === target) {
      return Array.isArray(v) ? v[0] : v;
    }
  }
  return undefined;
}

function parseValidatedIp(raw: string | undefined): string | null {
  if (!raw) return null;
  let candidate = raw.trim();
  if (!candidate) return null;

  // Strip IPv4 port suffix if proxy includes host:port (e.g. "203.0.113.5:12345")
  if (candidate.includes(".") && candidate.includes(":")) {
    const [host] = candidate.split(":");
    if (host) candidate = host.trim();
  }
  // Strip bracketed IPv6 with optional port (e.g. "[2001:db8::1]:443")
  if (candidate.startsWith("[")) {
    const endIdx = candidate.indexOf("]");
    if (endIdx > 1) {
      candidate = candidate.slice(1, endIdx);
    }
  }

  return isIP(candidate) !== 0 ? candidate : null;
}

export function getClientIpFromHeaders(headers: HeaderLike): string {
  // 1. Vercel edge environment: trust Vercel-injected edge headers only
  if (process.env.VERCEL === "1") {
    const vercelIp =
      parseValidatedIp(readHeader(headers, "x-vercel-forwarded-for")?.split(",").pop()) ||
      parseValidatedIp(readHeader(headers, "x-real-ip"));
    return vercelIp ?? "vercel-unknown";
  }

  // 2. Explicitly trusted reverse proxy: read X-Forwarded-For from the RIGHT (not index 0)
  if (process.env.TRUST_PROXY === "true") {
    const hopsRaw = Number(process.env.TRUSTED_PROXY_HOPS || "1");
    const trustedHops = Number.isFinite(hopsRaw) && hopsRaw >= 1 ? Math.floor(hopsRaw) : 1;

    const xff = readHeader(headers, "x-forwarded-for");
    if (xff) {
      const parts = xff
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
      const targetIdx = parts.length - trustedHops;
      if (targetIdx >= 0) {
        const ip = parseValidatedIp(parts[targetIdx]);
        if (ip) return ip;
      }
    }

    const realIp = parseValidatedIp(readHeader(headers, "x-real-ip"));
    if (realIp) return realIp;
    return "proxy-unknown";
  }

  // 3. Untrusted / local default: never trust client-supplied forwarding headers
  return "untrusted-local";
}

export function getClientIp(req: Request): string {
  return getClientIpFromHeaders(req.headers);
}
