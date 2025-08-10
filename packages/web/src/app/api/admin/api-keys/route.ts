import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';
import { createPartnerApiKey, getApiKeyStats } from '@/lib/api-keys';
import { z } from 'zod';

const createKeySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  partnerId: z.string().optional(),
  partnerEmail: z.string().email().optional(),
  rateLimitPerMinute: z.number().int().min(1).max(1000).default(60),
  rateLimitPerHour: z.number().int().min(1).max(10000).default(1000),
  rateLimitPerDay: z.number().int().min(1).max(100000).default(10000),
  allowedEndpoints: z.array(z.string()).optional(),
  notes: z.string().optional(),
  expiresAt: z.string().datetime().optional(),
});

// GET /api/admin/api-keys - List all API keys
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = Math.min(parseInt(searchParams.get('limit') || '10', 10), 50);
    const offset = (page - 1) * limit;

    const [apiKeys, totalCount] = await Promise.all([
      prisma.partnerApiKey.findMany({
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        select: {
          id: true,
          name: true,
          keyPrefix: true,
          partnerId: true,
          partnerEmail: true,
          rateLimitPerMinute: true,
          rateLimitPerHour: true,
          rateLimitPerDay: true,
          totalRequests: true,
          lastUsedAt: true,
          isActive: true,
          allowedEndpoints: true,
          notes: true,
          createdAt: true,
          updatedAt: true,
          expiresAt: true,
        },
      }),
      prisma.partnerApiKey.count(),
    ]);

    // Get usage stats for each key
    const apiKeysWithStats = await Promise.all(
      apiKeys.map(async key => {
        const stats = await getApiKeyStats(key.id, 7); // Last 7 days
        return {
          ...key,
          stats: {
            requestsLast7Days: stats.totalRequests,
            avgResponseTime: stats.avgResponseTime,
            errorRate: stats.errorRate,
          },
        };
      })
    );

    const totalPages = Math.ceil(totalCount / limit);

    return NextResponse.json({
      apiKeys: apiKeysWithStats,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    console.error('Failed to fetch API keys:', error);
    return NextResponse.json(
      { error: 'Failed to fetch API keys' },
      { status: 500 }
    );
  }
}

// POST /api/admin/api-keys - Create new API key
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = createKeySchema.parse(body);

    const { apiKey, keyRecord } = await createPartnerApiKey({
      ...data,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
    });

    return NextResponse.json(
      {
        success: true,
        apiKey, // Only returned once during creation
        keyRecord: {
          id: keyRecord.id,
          name: keyRecord.name,
          keyPrefix: keyRecord.keyPrefix,
          partnerId: keyRecord.partnerId,
          partnerEmail: keyRecord.partnerEmail,
          rateLimitPerMinute: keyRecord.rateLimitPerMinute,
          rateLimitPerHour: keyRecord.rateLimitPerHour,
          rateLimitPerDay: keyRecord.rateLimitPerDay,
          allowedEndpoints: keyRecord.allowedEndpoints,
          notes: keyRecord.notes,
          expiresAt: keyRecord.expiresAt,
          createdAt: keyRecord.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Failed to create API key:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create API key' },
      { status: 500 }
    );
  }
}
