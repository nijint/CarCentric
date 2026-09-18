/**
 * Unified Safe Error Handler for CarCentric API routes.
 * In production (NODE_ENV === 'production'), hides sensitive internal stack traces,
 * database errors, and secrets, returning sanitized client-friendly responses.
 * In all environments, writes full error details to server console.
 */
import { NextResponse } from 'next/server';

export interface SafeErrorOptions {
  status?: number;
  logPrefix?: string;
  context?: Record<string, any>;
}

export function safeErrorResponse(
  err: unknown,
  fallbackMessage = 'An unexpected server error occurred. Please try again later.',
  options: SafeErrorOptions = {}
): NextResponse {
  const status = options.status || 500;
  const isProduction = process.env.NODE_ENV === 'production';
  const prefix = options.logPrefix ? `[${options.logPrefix}] ` : '';

  // Log full internal error server-side
  console.error(`${prefix}Security/API Error:`, err, options.context || '');

  let userMessage = fallbackMessage;

  // In non-production, return detailed error message for easier debugging
  if (!isProduction) {
    if (err instanceof Error) {
      userMessage = `${fallbackMessage}: ${err.message}`;
    } else if (typeof err === 'string') {
      userMessage = `${fallbackMessage}: ${err}`;
    }
  } else {
    // In production, sanitize against SQL or Supabase keyword leaks
    if (err instanceof Error) {
      const msg = err.message.toLowerCase();
      // Only expose generic business logic errors that are safe and intentional
      if (
        msg.includes('required') ||
        msg.includes('invalid') ||
        msg.includes('not found') ||
        msg.includes('unauthorized') ||
        msg.includes('forbidden') ||
        msg.includes('rate limit')
      ) {
        userMessage = err.message.replace(/supabase|postgres|table|column|relation|uuid/gi, 'resource');
      }
    }
  }

  return NextResponse.json(
    {
      success: false,
      error: userMessage,
    },
    { status }
  );
}
