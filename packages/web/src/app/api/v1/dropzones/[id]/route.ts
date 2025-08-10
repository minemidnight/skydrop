import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';
import { incrementUsage, logApiUsage } from '@/lib/api-keys';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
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
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const includeReviews = searchParams.get('include_reviews') === 'true';
    const includeWeather = searchParams.get('include_weather') === 'true';

    // Fetch dropzone with optional related data
    const dropzone = await prisma.dropzone.findUnique({
      where: { id },
      include: {
        reviews: includeReviews
          ? {
              where: { isApproved: true },
              select: {
                id: true,
                rating: true,
                title: true,
                content: true,
                isAnonymous: true,
                createdAt: true,
              },
              orderBy: { createdAt: 'desc' },
              take: 20, // Limit to latest 20 reviews
            }
          : false,
        weather: includeWeather
          ? {
              select: {
                month: true,
                avgTempCelsius: true,
                avgWindSpeedKmh: true,
                rainyDaysPct: true,
                cloudCoverPct: true,
                visibility: true,
                jumpablePhrase: true,
                jumpableDaysPct: true,
              },
              orderBy: { month: 'asc' },
            }
          : false,
      },
    });

    const responseTime = Date.now() - startTime;

    if (!dropzone) {
      // Log the failed request
      await logApiUsage({
        apiKeyId,
        endpoint: `/api/v1/dropzones/${id}`,
        method: 'GET',
        userAgent: userAgent || undefined,
        ipAddress: ip,
        responseCode: 404,
        responseTime,
      });

      return NextResponse.json(
        {
          success: false,
          error: 'Dropzone not found',
          meta: {
            responseTime: `${responseTime}ms`,
            apiVersion: 'v1',
          },
        },
        { status: 404 }
      );
    }

    // Calculate average rating if reviews are included
    let averageRating = null;
    if (includeReviews && dropzone.reviews && dropzone.reviews.length > 0) {
      const ratings = dropzone.reviews.map(r => r.rating);
      averageRating =
        ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
    }

    const response = {
      success: true,
      data: {
        ...dropzone,
        ...(includeReviews &&
          averageRating && {
            averageRating: Math.round(averageRating * 10) / 10,
          }),
      },
      meta: {
        responseTime: `${responseTime}ms`,
        apiVersion: 'v1',
        includes: {
          reviews: includeReviews,
          weather: includeWeather,
        },
      },
    };

    // Log the successful request
    await Promise.all([
      incrementUsage(apiKeyId),
      logApiUsage({
        apiKeyId,
        endpoint: `/api/v1/dropzones/${id}`,
        method: 'GET',
        userAgent: userAgent || undefined,
        ipAddress: ip,
        responseCode: 200,
        responseTime,
        responseSize: JSON.stringify(response).length,
      }),
    ]);

    return NextResponse.json(response);
  } catch (error) {
    const responseTime = Date.now() - startTime;
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    console.error('API v1/dropzones/[id] error:', error);

    // Log the failed request
    if (apiKeyId) {
      await logApiUsage({
        apiKeyId,
        endpoint: `/api/v1/dropzones/${(await params).id}`,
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
