// Use Web Crypto API for Edge Runtime compatibility
import { prisma } from '@/server/db';
import type { PartnerApiKey } from '@prisma/client';

// Generate a new API key
export function generateApiKey(prefix = 'sdk'): string {
  const randomBytes = crypto.getRandomValues(new Uint8Array(32));
  return `${prefix}_${Array.from(randomBytes, byte => byte.toString(16).padStart(2, '0')).join('')}`;
}

// Hash an API key for storage
export async function hashApiKey(apiKey: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(apiKey);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer), byte =>
    byte.toString(16).padStart(2, '0')
  ).join('');
}

// Get key prefix for display (first 8 characters)
export function getKeyPrefix(apiKey: string): string {
  return apiKey.substring(0, 8);
}

// Create a new partner API key
export async function createPartnerApiKey(data: {
  name: string;
  partnerId?: string;
  partnerEmail?: string;
  rateLimitPerMinute?: number;
  rateLimitPerHour?: number;
  rateLimitPerDay?: number;
  allowedEndpoints?: string[];
  notes?: string;
  expiresAt?: Date;
}): Promise<{ apiKey: string; keyRecord: PartnerApiKey }> {
  const apiKey = generateApiKey('sdk');
  const keyHash = await hashApiKey(apiKey);
  const keyPrefix = getKeyPrefix(apiKey);

  const keyRecord = await prisma.partnerApiKey.create({
    data: {
      name: data.name,
      keyHash,
      keyPrefix,
      partnerId: data.partnerId,
      partnerEmail: data.partnerEmail,
      rateLimitPerMinute: data.rateLimitPerMinute || 60,
      rateLimitPerHour: data.rateLimitPerHour || 1000,
      rateLimitPerDay: data.rateLimitPerDay || 10000,
      allowedEndpoints: data.allowedEndpoints || [],
      notes: data.notes,
      expiresAt: data.expiresAt,
    },
  });

  return { apiKey, keyRecord };
}

// Validate an API key and return the key record
export async function validateApiKey(
  apiKey: string
): Promise<PartnerApiKey | null> {
  if (!apiKey) return null;

  const keyHash = await hashApiKey(apiKey);

  const keyRecord = await prisma.partnerApiKey.findUnique({
    where: { keyHash },
  });

  if (!keyRecord || !keyRecord.isActive) {
    return null;
  }

  // Check if key is expired
  if (keyRecord.expiresAt && keyRecord.expiresAt < new Date()) {
    return null;
  }

  return keyRecord;
}

// Check rate limits for an API key
export async function checkRateLimit(apiKeyId: string): Promise<{
  allowed: boolean;
  limitType?: string;
  resetTime?: Date;
}> {
  const now = new Date();
  const minuteWindow = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const hourWindow = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}`;
  const dayWindow = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const apiKey = await prisma.partnerApiKey.findUnique({
    where: { id: apiKeyId },
  });

  if (!apiKey) {
    return { allowed: false };
  }

  // Check minute limit
  const minuteUsage = await prisma.apiKeyRateLimit.findUnique({
    where: {
      apiKeyId_window_windowKey: {
        apiKeyId,
        window: 'minute',
        windowKey: minuteWindow,
      },
    },
  });

  if (minuteUsage && minuteUsage.requests >= apiKey.rateLimitPerMinute) {
    const resetTime = new Date(now);
    resetTime.setSeconds(59, 999);
    resetTime.setMinutes(resetTime.getMinutes() + 1, 0, 0);
    return { allowed: false, limitType: 'minute', resetTime };
  }

  // Check hour limit
  const hourUsage = await prisma.apiKeyRateLimit.findUnique({
    where: {
      apiKeyId_window_windowKey: {
        apiKeyId,
        window: 'hour',
        windowKey: hourWindow,
      },
    },
  });

  if (hourUsage && hourUsage.requests >= apiKey.rateLimitPerHour) {
    const resetTime = new Date(now);
    resetTime.setMinutes(59, 59, 999);
    resetTime.setHours(resetTime.getHours() + 1, 0, 0, 0);
    return { allowed: false, limitType: 'hour', resetTime };
  }

  // Check day limit
  const dayUsage = await prisma.apiKeyRateLimit.findUnique({
    where: {
      apiKeyId_window_windowKey: {
        apiKeyId,
        window: 'day',
        windowKey: dayWindow,
      },
    },
  });

  if (dayUsage && dayUsage.requests >= apiKey.rateLimitPerDay) {
    const resetTime = new Date(now);
    resetTime.setHours(23, 59, 59, 999);
    resetTime.setDate(resetTime.getDate() + 1);
    resetTime.setHours(0, 0, 0, 0);
    return { allowed: false, limitType: 'day', resetTime };
  }

  return { allowed: true };
}

// Increment usage counters
export async function incrementUsage(apiKeyId: string): Promise<void> {
  const now = new Date();
  const minuteWindow = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const hourWindow = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}`;
  const dayWindow = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // Update all rate limit windows
  await Promise.all([
    // Minute window
    prisma.apiKeyRateLimit.upsert({
      where: {
        apiKeyId_window_windowKey: {
          apiKeyId,
          window: 'minute',
          windowKey: minuteWindow,
        },
      },
      create: {
        apiKeyId,
        window: 'minute',
        windowKey: minuteWindow,
        requests: 1,
      },
      update: {
        requests: { increment: 1 },
        updatedAt: now,
      },
    }),
    // Hour window
    prisma.apiKeyRateLimit.upsert({
      where: {
        apiKeyId_window_windowKey: {
          apiKeyId,
          window: 'hour',
          windowKey: hourWindow,
        },
      },
      create: {
        apiKeyId,
        window: 'hour',
        windowKey: hourWindow,
        requests: 1,
      },
      update: {
        requests: { increment: 1 },
        updatedAt: now,
      },
    }),
    // Day window
    prisma.apiKeyRateLimit.upsert({
      where: {
        apiKeyId_window_windowKey: {
          apiKeyId,
          window: 'day',
          windowKey: dayWindow,
        },
      },
      create: {
        apiKeyId,
        window: 'day',
        windowKey: dayWindow,
        requests: 1,
      },
      update: {
        requests: { increment: 1 },
        updatedAt: now,
      },
    }),
    // Update the main API key record
    prisma.partnerApiKey.update({
      where: { id: apiKeyId },
      data: {
        totalRequests: { increment: 1 },
        lastUsedAt: now,
      },
    }),
  ]);
}

// Log API usage
export async function logApiUsage(data: {
  apiKeyId: string;
  endpoint: string;
  method: string;
  userAgent?: string;
  ipAddress?: string;
  responseCode: number;
  responseTime?: number;
  requestSize?: number;
  responseSize?: number;
  errorMessage?: string;
}): Promise<void> {
  await prisma.apiKeyUsageLog.create({ data });
}

// Clean up old rate limit records (run periodically)
export async function cleanupRateLimits(): Promise<void> {
  const twoDaysAgo = new Date();
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

  await prisma.apiKeyRateLimit.deleteMany({
    where: {
      createdAt: {
        lt: twoDaysAgo,
      },
    },
  });
}

// Get API key usage statistics
export async function getApiKeyStats(
  apiKeyId: string,
  days = 30
): Promise<{
  totalRequests: number;
  avgResponseTime: number | null;
  errorRate: number;
  topEndpoints: Array<{ endpoint: string; count: number }>;
  dailyUsage: Array<{ date: string; requests: number; errors: number }>;
}> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const [totalStats, topEndpoints, dailyUsage] = await Promise.all([
    // Total stats
    prisma.apiKeyUsageLog.aggregate({
      where: {
        apiKeyId,
        createdAt: { gte: startDate },
      },
      _count: { id: true },
      _avg: { responseTime: true },
    }),
    // Top endpoints
    prisma.apiKeyUsageLog.groupBy({
      by: ['endpoint'],
      where: {
        apiKeyId,
        createdAt: { gte: startDate },
      },
      _count: { endpoint: true },
      orderBy: { _count: { endpoint: 'desc' } },
      take: 10,
    }),
    // Daily usage
    prisma.$queryRaw<Array<{ date: string; requests: bigint; errors: bigint }>>`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as requests,
        COUNT(CASE WHEN response_code >= 400 THEN 1 END) as errors
      FROM "ApiKeyUsageLog" 
      WHERE api_key_id = ${apiKeyId} 
        AND created_at >= ${startDate}
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `,
  ]);

  const errorCount = await prisma.apiKeyUsageLog.count({
    where: {
      apiKeyId,
      createdAt: { gte: startDate },
      responseCode: { gte: 400 },
    },
  });

  return {
    totalRequests: totalStats._count.id,
    avgResponseTime: totalStats._avg.responseTime,
    errorRate:
      totalStats._count.id > 0 ? (errorCount / totalStats._count.id) * 100 : 0,
    topEndpoints: topEndpoints.map(e => ({
      endpoint: e.endpoint,
      count: e._count.endpoint,
    })),
    dailyUsage: dailyUsage.map(d => ({
      date: d.date,
      requests: Number(d.requests),
      errors: Number(d.errors),
    })),
  };
}
