import { updateCurrencyRates, needsRateUpdate } from '@/lib/currency';
import { NextRequest } from 'next/server';

// POST /api/currency/update - Update exchange rates (can be called by cron job)
export async function POST(request: NextRequest) {
  try {
    // Simple auth check for cron jobs
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if update is needed
    const updateNeeded = await needsRateUpdate();

    if (!updateNeeded) {
      return Response.json({
        message: 'Rates are up to date',
        updatedAt: new Date().toISOString(),
      });
    }

    // Update rates
    await updateCurrencyRates();

    return Response.json({
      message: 'Currency rates updated successfully',
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to update currency rates:', error);
    return Response.json(
      {
        error: 'Failed to update currency rates',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

// GET /api/currency/update - Get last update info
export async function GET() {
  try {
    const { prisma } = await import('@/server/db');

    const latestRate = await prisma.currencyRate.findFirst({
      orderBy: { fetchedAt: 'desc' },
      select: { fetchedAt: true, fromCode: true, toCode: true },
    });

    const updateNeeded = await needsRateUpdate();

    return Response.json({
      lastUpdated: latestRate?.fetchedAt || null,
      needsUpdate: updateNeeded,
      sampleRate: latestRate
        ? {
            from: latestRate.fromCode,
            to: latestRate.toCode,
          }
        : null,
    });
  } catch (error) {
    console.error('Failed to get currency update info:', error);
    return Response.json(
      {
        error: 'Failed to get currency info',
      },
      { status: 500 }
    );
  }
}
