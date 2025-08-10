import { NextRequest, NextResponse } from 'next/server';
import {
  performanceMonitor,
  getPerformanceRecommendations,
} from '@/lib/performance';
import { getCacheStats, cleanupCache } from '@/lib/cache';
import { dbOptimization } from '@/lib/db-optimization';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  try {
    switch (action) {
      case 'summary':
        return NextResponse.json({
          performance: performanceMonitor.getSummary(),
          cache: getCacheStats(),
          database: {
            health: await dbOptimization.checkHealth(),
            queries: dbOptimization.getQueryMetrics(),
            pool: dbOptimization.getPoolStats(),
          },
          recommendations: getPerformanceRecommendations(),
        });

      case 'cleanup':
        await cleanupCache();
        dbOptimization.clearMetrics();
        performanceMonitor.clear();

        return NextResponse.json({
          message: 'Performance data and cache cleaned up successfully',
        });

      case 'cache-stats':
        return NextResponse.json(getCacheStats());

      case 'db-health':
        return NextResponse.json(await dbOptimization.checkHealth());

      default:
        return NextResponse.json(
          {
            error:
              'Invalid action. Available actions: summary, cleanup, cache-stats, db-health',
          },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('[Performance API] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, data } = body;

    switch (action) {
      case 'record-metric':
        performanceMonitor.recordMetric(data.name, data.value, data.metadata);
        return NextResponse.json({ success: true });

      case 'record-vital':
        performanceMonitor.recordWebVital(
          data.name,
          data.value,
          data.rating,
          data.delta
        );
        return NextResponse.json({ success: true });

      default:
        return NextResponse.json(
          {
            error:
              'Invalid action. Available actions: record-metric, record-vital',
          },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('[Performance API] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
