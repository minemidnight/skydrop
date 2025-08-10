import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

const WINDOW_MS = 60_000; // 1 minute
const MAX_REQ = 120; // per IP per window

const buckets = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: NextRequest): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0]?.trim() || 'unknown';
  const xri = req.headers.get('x-real-ip');
  if (xri) return xri;
  return 'unknown';
}

export async function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  const ip = getClientIp(req);

  // Check if this is an API key protected endpoint
  const isApiKeyRoute = url.pathname.startsWith('/api/v1/');
  const isPublicApiRoute = url.pathname.startsWith('/api/') && !isApiKeyRoute;

  if (isApiKeyRoute) {
    // Handle API key authentication and rate limiting
    return await handleApiKeyRequest(req);
  }

  if (isPublicApiRoute) {
    // Handle general rate limiting for public API routes
    return handleGeneralRateLimit(req, ip);
  }

  return NextResponse.next();
}

async function handleApiKeyRequest(req: NextRequest): Promise<NextResponse> {
  const apiKey =
    req.headers.get('x-api-key') ||
    req.headers.get('authorization')?.replace('Bearer ', '');

  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          'API key is required. Please include X-API-Key header or Authorization: Bearer <key>',
      },
      { status: 401 }
    );
  }

  try {
    // Import here to avoid edge runtime issues
    const { validateApiKey, checkRateLimit } = await import('@/lib/api-keys');

    const keyRecord = await validateApiKey(apiKey);

    if (!keyRecord) {
      return NextResponse.json(
        { error: 'Invalid or expired API key' },
        { status: 401 }
      );
    }

    // Check rate limits
    const rateLimit = await checkRateLimit(keyRecord.id);

    if (!rateLimit.allowed) {
      const headers: Record<string, string> = {
        'X-RateLimit-Limit': String(
          rateLimit.limitType === 'minute'
            ? keyRecord.rateLimitPerMinute
            : rateLimit.limitType === 'hour'
              ? keyRecord.rateLimitPerHour
              : keyRecord.rateLimitPerDay
        ),
        'X-RateLimit-Remaining': '0',
        'Retry-After': String(
          Math.ceil((rateLimit.resetTime!.getTime() - Date.now()) / 1000)
        ),
      };

      if (rateLimit.resetTime) {
        headers['X-RateLimit-Reset'] = String(
          Math.floor(rateLimit.resetTime.getTime() / 1000)
        );
      }

      return NextResponse.json(
        {
          error: `Rate limit exceeded for ${rateLimit.limitType} window. Please try again later.`,
          resetAt: rateLimit.resetTime?.toISOString(),
        },
        { status: 429, headers }
      );
    }

    // Check endpoint permissions
    if (
      keyRecord.allowedEndpoints &&
      Array.isArray(keyRecord.allowedEndpoints) &&
      keyRecord.allowedEndpoints.length > 0
    ) {
      const endpoint = req.nextUrl.pathname;
      const isAllowed = keyRecord.allowedEndpoints.some(pattern => {
        const patternStr = String(pattern);
        if (patternStr === '*') return true;
        if (patternStr.endsWith('*')) {
          return endpoint.startsWith(patternStr.slice(0, -1));
        }
        return endpoint === patternStr;
      });

      if (!isAllowed) {
        return NextResponse.json(
          {
            error:
              'Access denied. This endpoint is not allowed for your API key.',
          },
          { status: 403 }
        );
      }
    }

    // Set API key info in headers for the request
    const response = NextResponse.next();
    response.headers.set('x-api-key-id', keyRecord.id);
    response.headers.set('x-partner-id', keyRecord.partnerId || '');

    return response;
  } catch (error) {
    console.error('API key middleware error:', error);
    return NextResponse.json(
      { error: 'Internal server error during authentication' },
      { status: 500 }
    );
  }
}

function handleGeneralRateLimit(req: NextRequest, ip: string): NextResponse {
  const now = Date.now();
  const key = String(ip);
  const bucket = buckets.get(key) ?? { count: 0, resetAt: now + WINDOW_MS };

  if (now > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = now + WINDOW_MS;
  }

  bucket.count += 1;
  buckets.set(key, bucket);

  if (bucket.count > MAX_REQ) {
    return NextResponse.json(
      { error: 'Too many requests. Please slow down.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil((bucket.resetAt - now) / 1000)),
          'X-RateLimit-Limit': String(MAX_REQ),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': String(Math.floor(bucket.resetAt / 1000)),
        },
      }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*'],
};
