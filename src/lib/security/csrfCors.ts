/**
 * CSRF and CORS security verification utilities for CarCentric.
 * Validates request origins on state-modifying requests (POST, PATCH, PUT, DELETE).
 */
import { NextRequest, NextResponse } from 'next/server';

export function verifyRequestOrigin(request: NextRequest): boolean {
  // Safe read-only methods don't mutate state
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase())) {
    return true;
  }

  const originHeader = request.headers.get('origin');
  const hostHeader = request.headers.get('host');

  // If origin is not provided, check referer header
  if (!originHeader) {
    const refererHeader = request.headers.get('referer');
    if (!refererHeader) {
      // In local development or server-to-server calls, allow if no host mismatch
      return process.env.NODE_ENV !== 'production';
    }

    try {
      const refererUrl = new URL(refererHeader);
      return refererUrl.host === hostHeader;
    } catch {
      return false;
    }
  }

  try {
    const originUrl = new URL(originHeader);
    // Origin host must match Host header
    if (hostHeader && originUrl.host === hostHeader) {
      return true;
    }

    // Allowed domains in production
    const allowedHosts = [
      'carcentric.com',
      'www.carcentric.com',
      'localhost:3000',
      '127.0.0.1:3000',
    ];

    if (process.env.NEXT_PUBLIC_SITE_URL) {
      try {
        allowedHosts.push(new URL(process.env.NEXT_PUBLIC_SITE_URL).host);
      } catch {
        // ignore
      }
    }

    return allowedHosts.includes(originUrl.host);
  } catch {
    return false;
  }
}

export function applyCorsHeaders(response: NextResponse, request: NextRequest): NextResponse {
  const origin = request.headers.get('origin') || '*';
  response.headers.set('Access-Control-Allow-Credentials', 'true');
  response.headers.set('Access-Control-Allow-Origin', origin);
  response.headers.set('Access-Control-Allow-Methods', 'GET,DELETE,PATCH,POST,PUT,OPTIONS');
  response.headers.set(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );
  return response;
}
