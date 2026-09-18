/**
 * Sliding Window In-Memory Rate Limiter for CarCentric API routes.
 * Defends against Brute Force Login, Credential Stuffing, and Denial of Service.
 */
import { NextRequest, NextResponse } from 'next/server';

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

// In-memory store keyed by IP/User + action key
const rateLimitStore = new Map<string, RateLimitRecord>();

// Clean up stale records periodically (every 5 minutes)
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of rateLimitStore.entries()) {
      if (now > record.resetTime) {
        rateLimitStore.delete(key);
      }
    }
  }, 5 * 60 * 1000);
}

export interface RateLimitConfig {
  limit: number;      // Maximum requests allowed in window
  windowSeconds: number; // Window duration in seconds
}

export const RATE_LIMIT_TIERS = {
  AUTH: { limit: 10, windowSeconds: 60 },         // 10 attempts per minute
  REGISTRATION: { limit: 5, windowSeconds: 60 },  // 5 registrations per minute
  ORDERS: { limit: 20, windowSeconds: 60 },       // 20 order submissions per minute
  REPORTS: { limit: 30, windowSeconds: 60 },      // 30 report publications per minute
  ADMIN: { limit: 60, windowSeconds: 60 },        // 60 admin ops per minute
  PUBLIC: { limit: 100, windowSeconds: 60 },      // 100 read ops per minute
};

export function getClientIP(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0].trim();
    if (firstIp) return firstIp;
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return '127.0.0.1';
}

/**
 * Check rate limit. Returns null if within limit, or a 429 NextResponse if rate limit exceeded.
 */
export function checkRateLimit(
  request: NextRequest,
  actionKey: string,
  config: RateLimitConfig = RATE_LIMIT_TIERS.PUBLIC
): NextResponse | null {
  const ip = getClientIP(request);
  const key = `${actionKey}:${ip}`;
  const now = Date.now();
  const windowMs = config.windowSeconds * 1000;

  const record = rateLimitStore.get(key);

  if (!record || now > record.resetTime) {
    rateLimitStore.set(key, { count: 1, resetTime: now + windowMs });
    return null;
  }

  record.count += 1;

  if (record.count > config.limit) {
    const retryAfterSec = Math.ceil((record.resetTime - now) / 1000);

    return NextResponse.json(
      {
        success: false,
        error: `Rate limit exceeded. Too many requests for ${actionKey}. Please retry in ${retryAfterSec} seconds.`,
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(retryAfterSec),
          'X-RateLimit-Limit': String(config.limit),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': String(Math.ceil(record.resetTime / 1000)),
        },
      }
    );
  }

  return null;
}
