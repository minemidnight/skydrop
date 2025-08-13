import { NextRequest, NextResponse } from 'next/server';
import { optimizedQueries } from '@/lib/db-optimization';
import { dropzoneFilterSchema } from '@/lib/validation';

export async function GET(request: NextRequest) {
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
  const limit = parseInt(searchParams.get('limit') || '20', 10);
  const offset = (page - 1) * limit;

  try {
    const { withPerformanceMonitoring } = await import('@/lib/performance');

    const result = await withPerformanceMonitoring(
      'dropzones-list',
      async () => {
        return optimizedQueries.searchDropzones({
          q,
          country,
          maxPrice: typeof maxPrice === 'number' ? maxPrice : undefined,
          hasAff: typeof hasAff === 'boolean' ? hasAff : undefined,
          indoorTunnel:
            typeof indoorTunnel === 'boolean' ? indoorTunnel : undefined,
          isYearRound:
            typeof isYearRound === 'boolean' ? isYearRound : undefined,
          lat: typeof lat === 'number' ? lat : undefined,
          lon: typeof lon === 'number' ? lon : undefined,
          radiusKm: typeof radiusKm === 'number' ? radiusKm : undefined,
          limit,
          offset,
        });
      }
    );

    const totalPages = Math.ceil(result.total / limit);
    const hasNextPage = result.hasMore;
    const hasPrevPage = page > 1;

    return NextResponse.json(
      {
        dropzones: result.dropzones.map(dz => {
          const ratings = dz.reviews?.map(r => r.rating) || [];
          const avgRating =
            ratings.length > 0
              ? ratings.reduce((a, b) => a + b, 0) / ratings.length
              : null;
          return {
            ...dz,
            rating: avgRating,
            reviewCount: ratings.length,
            verified: Boolean((dz as any).listing),
            reviews: undefined, // Remove reviews from response
          };
        }),
        pagination: {
          page,
          limit,
          totalCount: result.total,
          totalPages,
          hasNextPage,
          hasPrevPage,
        },
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
          'X-Performance': 'optimized',
        },
      }
    );
  } catch (error) {
    console.error('Failed to fetch dropzones:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dropzones' },
      { status: 500 }
    );
  }
}
