import { NextRequest, NextResponse } from 'next/server';
import { optimizedQueries } from '@/lib/db-optimization';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  // Parse bounds for map viewport optimization
  const north = parseFloat(searchParams.get('north') || '');
  const south = parseFloat(searchParams.get('south') || '');
  const east = parseFloat(searchParams.get('east') || '');
  const west = parseFloat(searchParams.get('west') || '');

  const bounds =
    north && south && east && west ? { north, south, east, west } : undefined;
  const wantTunnels = searchParams.get('tunnels') === '1';
  const wantAff = searchParams.get('aff') === '1';

  try {
    const { withPerformanceMonitoring } = await import('@/lib/performance');

    const markers = await withPerformanceMonitoring(
      'dropzone-markers',
      async () => {
        return optimizedQueries.getDropzoneMarkers(bounds);
      }
    );

    // Enrich markers with optional flags like indoorTunnel when available
    let enriched = Array.isArray(markers)
      ? markers.map((m: any) => ({
          ...m,
          indoorTunnel: Boolean(m?.indoorTunnel),
          hasAff: Boolean(m?.hasAff),
        }))
      : [];

    if (wantTunnels) {
      enriched = enriched.filter((m: any) => m?.indoorTunnel);
    }
    if (wantAff) {
      enriched = enriched.filter((m: any) => m?.hasAff);
    }

    return NextResponse.json(enriched, {
      headers: {
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1800',
        'X-Performance': 'optimized',
        'X-Cache-Key': bounds ? `markers:bounded` : 'markers:all',
      },
    });
  } catch (error) {
    console.error('Failed to fetch dropzone markers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dropzone markers' },
      { status: 500 }
    );
  }
}
