import { prisma } from '@/server/db';
import { updateDropzoneWeather } from '@/lib/weather';
import { NextRequest } from 'next/server';

// POST /api/weather/update - Update weather data for all dropzones or specific dropzone
export async function POST(request: NextRequest) {
  try {
    // Simple auth check for cron jobs
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { dropzoneId } = await request.json().catch(() => ({}));

    if (dropzoneId) {
      // Update specific dropzone
      const dropzone = await prisma.dropzone.findUnique({
        where: { id: dropzoneId },
        select: { id: true, latitude: true, longitude: true, name: true },
      });

      if (!dropzone) {
        return Response.json({ error: 'Dropzone not found' }, { status: 404 });
      }

      await updateDropzoneWeather(
        dropzone.id,
        dropzone.latitude,
        dropzone.longitude
      );

      return Response.json({
        message: `Weather data updated for ${dropzone.name}`,
        dropzoneId: dropzone.id,
        updatedAt: new Date().toISOString(),
      });
    } else {
      // Update all dropzones (for cron job)
      const dropzones = await prisma.dropzone.findMany({
        select: { id: true, latitude: true, longitude: true, name: true },
      });

      let updated = 0;
      let errors = 0;

      for (const dropzone of dropzones) {
        try {
          await updateDropzoneWeather(
            dropzone.id,
            dropzone.latitude,
            dropzone.longitude
          );
          updated++;
        } catch (error) {
          console.error(
            `Failed to update weather for ${dropzone.name}:`,
            error
          );
          errors++;
        }
      }

      return Response.json({
        message: `Weather data updated for ${updated} dropzones`,
        updated,
        errors,
        total: dropzones.length,
        updatedAt: new Date().toISOString(),
      });
    }
  } catch (error) {
    console.error('Error updating weather data:', error);
    return Response.json(
      {
        error: 'Failed to update weather data',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

// GET /api/weather/update - Get last weather update info
export async function GET() {
  try {
    // Get the most recent weather data update
    const latestWeatherData = await prisma.weatherData.findFirst({
      orderBy: { updatedAt: 'desc' },
      include: {
        dropzone: {
          select: { name: true },
        },
      },
    });

    // Count total dropzones with weather data
    const dropzonesWithWeather = await prisma.weatherData.groupBy({
      by: ['dropzoneId'],
      _count: { dropzoneId: true },
    });

    const totalDropzones = await prisma.dropzone.count();

    return Response.json({
      lastUpdated: latestWeatherData?.updatedAt || null,
      lastDropzoneName: latestWeatherData?.dropzone.name || null,
      dropzonesWithWeather: dropzonesWithWeather.length,
      totalDropzones,
      coverage:
        totalDropzones > 0
          ? Math.round((dropzonesWithWeather.length / totalDropzones) * 100)
          : 0,
    });
  } catch (error) {
    console.error('Error getting weather update info:', error);
    return Response.json(
      {
        error: 'Failed to get weather info',
      },
      { status: 500 }
    );
  }
}
