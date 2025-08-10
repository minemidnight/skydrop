import { prisma } from '@/server/db';

// GET /api/currency/rates - Get current exchange rates
export async function GET() {
  try {
    // Get all current rates (within last 24 hours)
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const rates = await prisma.currencyRate.findMany({
      where: {
        fetchedAt: {
          gte: dayAgo,
        },
      },
      orderBy: { fetchedAt: 'desc' },
    });

    // Convert to a rates object for easier consumption
    const ratesObject: Record<string, number> = {};

    rates.forEach(rate => {
      const key = `${rate.fromCode}_${rate.toCode}`;
      ratesObject[key] = rate.rate;
    });

    return Response.json(
      {
        rates: ratesObject,
        lastUpdated: rates.length > 0 ? rates[0]?.fetchedAt : null,
        count: rates.length,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200', // Cache for 1 hour
        },
      }
    );
  } catch (error) {
    console.error('Failed to fetch currency rates:', error);
    return Response.json(
      {
        error: 'Failed to fetch currency rates',
        rates: {},
        lastUpdated: null,
        count: 0,
      },
      { status: 500 }
    );
  }
}
