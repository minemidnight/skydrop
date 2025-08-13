import { prisma } from '@/server/db';
import { fetchCurrentWeather } from '@/lib/weather';
import { NextRequest } from 'next/server';

type Props = {
  params: Promise<{ dropzoneId: string }>;
};

// GET /api/weather/[dropzoneId] - Get weather data for a dropzone
export async function GET(request: NextRequest, { params }: Props) {
  try {
    const { dropzoneId } = await params;

    // Get dropzone coordinates
    const dropzone = await prisma.dropzone.findUnique({
      where: { id: dropzoneId },
      select: { latitude: true, longitude: true, name: true },
    });

    if (!dropzone) {
      return Response.json({ error: 'Dropzone not found' }, { status: 404 });
    }

    // Get seasonal weather data from database
    const seasonalWeather = await prisma.weatherData.findMany({
      where: { dropzoneId },
      orderBy: { month: 'asc' },
    });

    // Get current weather (if API key is configured)
    const currentWeather = await fetchCurrentWeather(
      dropzone.latitude,
      dropzone.longitude
    );

    // Calculate best months
    const bestMonths = seasonalWeather
      .sort((a, b) => (b.jumpableDaysPct || 0) - (a.jumpableDaysPct || 0))
      .slice(0, 4)
      .map(w =>
        new Date(2000, w.month - 1).toLocaleDateString('en', { month: 'short' })
      );

    // Get current month data
    const currentMonth = new Date().getMonth() + 1;
    const currentMonthData = seasonalWeather.find(
      w => w.month === currentMonth
    );

    return Response.json(
      {
        dropzoneId,
        dropzoneName: dropzone.name,
        coordinates: {
          latitude: dropzone.latitude,
          longitude: dropzone.longitude,
        },
        current: currentWeather,
        seasonal: seasonalWeather,
        bestMonths,
        currentMonth: {
          month: currentMonth,
          data: currentMonthData,
        },
      },
      {
        headers: {
          // Current weather changes often (15m); seasonal is stable (1 week)
          'Cache-Control':
            'public, s-maxage=900, stale-while-revalidate=604800',
        },
      }
    );
  } catch (error) {
    console.error('Error fetching weather data:', error);
    return Response.json(
      {
        error: 'Failed to fetch weather data',
      },
      { status: 500 }
    );
  }
}
