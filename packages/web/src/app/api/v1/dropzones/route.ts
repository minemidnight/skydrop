import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';
import { incrementUsage, logApiUsage } from '@/lib/api-keys';
import { dropzoneFilterSchema } from '@/lib/validation';
import type { Prisma } from '@prisma/client';
import { haversineDistanceKm } from '@/lib/geo';

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  const apiKeyId = request.headers.get('x-api-key-id');
  const userAgent = request.headers.get('user-agent');
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';

  if (!apiKeyId) {
    return NextResponse.json(
      { error: 'API key authentication failed' },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);

    // Parse query parameters
    const raw: Record<string, string> = {};
    for (const [k, v] of searchParams.entries()) {
      raw[k] = v;
    }

    const parsed = dropzoneFilterSchema.safeParse(raw);
    const {
      q,
      country,
      maxPrice,
      hasAff,
      indoorTunnel,
      isYearRound,
      lat,
      lon,
      radiusKm,
    } = parsed.success ? parsed.data : {};

    // Pagination parameters
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = Math.min(
      parseInt(searchParams.get('limit') || '50', 10),
      100
    ); // Max 100 per request
    const offset = (page - 1) * limit;

    // Build where clause
    const orClauses: Prisma.DropzoneWhereInput[] = [
      ...(q
        ? [
            { name: { contains: q, mode: 'insensitive' as const } },
            { city: { contains: q, mode: 'insensitive' as const } },
            { region: { contains: q, mode: 'insensitive' as const } },
            { country: { contains: q, mode: 'insensitive' as const } },
          ]
        : []),
      ...(typeof maxPrice === 'number'
        ? [{ priceTandem: { lte: maxPrice } }, { priceAff: { lte: maxPrice } }]
        : []),
    ];

    const where: Prisma.DropzoneWhereInput = {
      ...(country ? { country: { equals: country, mode: 'insensitive' } } : {}),
      ...(typeof hasAff === 'boolean' ? { hasAff } : {}),
      ...(typeof indoorTunnel === 'boolean' ? { indoorTunnel } : {}),
      ...(typeof isYearRound === 'boolean' ? { isYearRound } : {}),
      ...(orClauses.length > 0 ? { OR: orClauses } : {}),
    };

    // Get total count
    const totalCount = await prisma.dropzone.count({ where });

    // Fetch dropzones
    const result = await prisma.dropzone.findMany({
      where,
      orderBy: [{ country: 'asc' }, { name: 'asc' }],
      take: limit,
      skip: offset,
      select: {
        id: true,
        name: true,
        country: true,
        region: true,
        city: true,
        latitude: true,
        longitude: true,
        currency: true,
        priceTandem: true,
        priceAff: true,
        website: true,
        phone: true,
        email: true,
        description: true,
        altitudeMeters: true,
        aircraft: true,
        facilities: true,
        isYearRound: true,
        indoorTunnel: true,
        hasAff: true,
        rating: true,
        openingMonths: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Apply radius filter if provided
    const dropzones =
      typeof lat === 'number' &&
      typeof lon === 'number' &&
      typeof radiusKm === 'number'
        ? result.filter(
            d =>
              haversineDistanceKm(
                { lat, lon },
                { lat: d.latitude, lon: d.longitude }
              ) <= radiusKm
          )
        : result;

    const totalPages = Math.ceil(totalCount / limit);
    const responseTime = Date.now() - startTime;

    // Log the API usage
    await Promise.all([
      incrementUsage(apiKeyId),
      logApiUsage({
        apiKeyId,
        endpoint: '/api/v1/dropzones',
        method: 'GET',
        userAgent: userAgent || undefined,
        ipAddress: ip,
        responseCode: 200,
        responseTime,
        requestSize: JSON.stringify(raw).length,
        responseSize: JSON.stringify({
          dropzones,
          pagination: { page, limit, totalCount, totalPages },
        }).length,
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: dropzones,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      meta: {
        responseTime: `${responseTime}ms`,
        apiVersion: 'v1',
      },
    });
  } catch (error) {
    const responseTime = Date.now() - startTime;
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    console.error('API v1/dropzones error:', error);

    // Log the failed request
    if (apiKeyId) {
      await logApiUsage({
        apiKeyId,
        endpoint: '/api/v1/dropzones',
        method: 'GET',
        userAgent: userAgent || undefined,
        ipAddress: ip,
        responseCode: 500,
        responseTime,
        errorMessage,
      });
    }

    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error',
        meta: {
          responseTime: `${responseTime}ms`,
          apiVersion: 'v1',
        },
      },
      { status: 500 }
    );
  }
}
