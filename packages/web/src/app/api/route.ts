import { prisma } from '@/server/db';
import { dropzoneSubmissionSchema, reviewSchema } from '@/lib/validation';

export async function GET(request: Request) {
  const url = new URL(request.url);

  if (url.pathname === '/api/reviews') {
    const dropzoneId = url.searchParams.get('dropzoneId');

    if (!dropzoneId) {
      return Response.json({ error: 'dropzoneId required' }, { status: 400 });
    }

    const reviews = await prisma.review.findMany({
      where: {
        dropzoneId,
        isApproved: true,
      },
      select: {
        id: true,
        rating: true,
        title: true,
        content: true,
        isAnonymous: true,
        createdAt: true,
        user: {
          select: {
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return Response.json(
      { reviews },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      }
    );
  }

  return Response.json({ status: 'ok', service: 'skydrop', version: 2 });
}

// Submissions API endpoint
export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    if (url.pathname === '/api/submissions') {
      const body = await request.json();
      const parsed = dropzoneSubmissionSchema.safeParse(body);

      if (!parsed.success) {
        return Response.json(
          { error: 'Invalid submission data', details: parsed.error.issues },
          { status: 400 }
        );
      }

      const submission = await prisma.dropzoneSubmission.create({
        data: {
          dropzoneId: parsed.data.dropzoneId,
          submitterName: parsed.data.submitterName,
          submitterEmail: parsed.data.submitterEmail,
          message: parsed.data.message,
          payload: parsed.data.payload,
          status: 'PENDING',
        },
      });

      return Response.json({ id: submission.id }, { status: 201 });
    }

    return Response.json({ error: 'Not found' }, { status: 404 });
  } catch (error) {
    console.error('Error creating submission:', error);
    return Response.json(
      { error: 'Failed to create submission' },
      { status: 500 }
    );
  }
}

// Reviews API endpoint
export async function PATCH(request: Request) {
  try {
    const url = new URL(request.url);
    if (url.pathname === '/api/reviews') {
      const body = await request.json();
      const parsed = reviewSchema.safeParse(body);

      if (!parsed.success) {
        return Response.json(
          { error: 'Invalid review data', details: parsed.error.issues },
          { status: 400 }
        );
      }

      // Get userId from session (you might need to implement proper auth here)
      // For now, creating reviews without userId for anonymous reviews
      const review = await prisma.review.create({
        data: {
          dropzoneId: parsed.data.dropzoneId,
          rating: parsed.data.rating,
          title: parsed.data.title,
          content: parsed.data.content,
          isAnonymous: parsed.data.isAnonymous,
          isApproved: false, // Reviews need approval
        },
      });

      return Response.json({ id: review.id }, { status: 201 });
    }

    return Response.json({ error: 'Not found' }, { status: 404 });
  } catch (error) {
    console.error('Error creating review:', error);
    return Response.json({ error: 'Failed to create review' }, { status: 500 });
  }
}

// Currency API endpoint
export async function PUT(request: Request) {
  try {
    const url = new URL(request.url);
    if (url.pathname === '/api/currency/rates') {
      // Update currency rates
      const { updateCurrencyRates } = await import('@/lib/currency');
      await updateCurrencyRates();
      return Response.json({ success: true });
    }

    if (url.pathname === '/api/currency/convert') {
      const { searchParams } = url;
      const amount = parseFloat(searchParams.get('amount') || '0');
      const from = searchParams.get('from') || 'USD';
      const to = searchParams.get('to') || 'USD';

      if (!amount || amount <= 0) {
        return Response.json({ error: 'Invalid amount' }, { status: 400 });
      }

      const { convertPrice } = await import('@/lib/currency');
      const conversion = await convertPrice(amount, from, to);

      if (!conversion) {
        return Response.json(
          { error: 'Conversion not available' },
          { status: 404 }
        );
      }

      return Response.json(conversion);
    }

    return Response.json({ error: 'Not found' }, { status: 404 });
  } catch (error) {
    console.error('Currency API error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Weather API endpoint
export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    if (url.pathname === '/api/weather') {
      const dropzoneId = url.searchParams.get('dropzoneId');

      if (!dropzoneId) {
        return Response.json({ error: 'dropzoneId required' }, { status: 400 });
      }

      const weatherData = await prisma.weatherData.findMany({
        where: { dropzoneId },
        orderBy: { month: 'asc' },
      });

      const { getSeasonalityText, getBestMonths } = await import(
        '@/lib/currency'
      );

      const jumpableDays = weatherData.map(w => w.jumpableDaysPct || 0);
      const seasonalityText =
        jumpableDays.length > 0 ? getSeasonalityText(jumpableDays) : 'No data';
      const bestMonths = getBestMonths(
        weatherData.map(w => ({
          month: w.month,
          temperature: w.avgTempCelsius || 0,
          windSpeed: w.avgWindSpeedKmh || 0,
          jumpableDays: w.jumpableDaysPct || 0,
          conditions: w.jumpablePhrase || '',
        }))
      );

      return Response.json({
        monthlyData: weatherData,
        seasonality: seasonalityText,
        bestMonths,
      });
    }

    return Response.json({ error: 'Not found' }, { status: 404 });
  } catch (error) {
    console.error('Weather API error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PWA Manifest API endpoint
export async function OPTIONS(request: Request) {
  try {
    const url = new URL(request.url);
    if (url.pathname === '/api/manifest') {
      const manifest = {
        name: 'SkyDrop Directory',
        short_name: 'SkyDrop',
        description: 'Find and compare skydiving dropzones worldwide',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#2563eb',
        orientation: 'portrait-primary',
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
        categories: ['travel', 'sports', 'lifestyle'],
        screenshots: [
          {
            src: '/screenshot-mobile.png',
            sizes: '390x844',
            type: 'image/png',
            form_factor: 'narrow',
          },
          {
            src: '/screenshot-desktop.png',
            sizes: '1280x720',
            type: 'image/png',
            form_factor: 'wide',
          },
        ],
      };

      return Response.json(manifest, {
        headers: {
          'Content-Type': 'application/manifest+json',
          'Cache-Control': 'public, max-age=31536000',
        },
      });
    }

    return Response.json({ error: 'Not found' }, { status: 404 });
  } catch (error) {
    console.error('Manifest API error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
