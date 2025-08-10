import { prisma } from '@/server/db';
import { reviewSchema } from '@/lib/validation';

// GET /api/reviews - List approved reviews for a dropzone
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const dropzoneId = url.searchParams.get('dropzoneId');

    if (!dropzoneId) {
      return Response.json(
        { error: 'dropzoneId parameter is required' },
        { status: 400 }
      );
    }

    const reviews = await prisma.review.findMany({
      where: {
        dropzoneId,
        isApproved: true,
      },
      include: {
        user: {
          select: { email: true },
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
  } catch (error) {
    console.error('Error fetching reviews:', error);
    return Response.json({ error: 'Failed to fetch reviews' }, { status: 500 });
  }
}

// POST /api/reviews - Create a new review
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        {
          error: 'Invalid review data',
          details: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    // TODO: Get userId from session/auth
    // For now, creating reviews without userId for anonymous reviews
    const review = await prisma.review.create({
      data: {
        dropzoneId: parsed.data.dropzoneId,
        rating: parsed.data.rating,
        title: parsed.data.title || null,
        content: parsed.data.content || null,
        isAnonymous: parsed.data.isAnonymous || false,
        isApproved: false, // Reviews need approval by default
        // userId: currentUserId, // TODO: Add when auth is implemented
      },
    });

    return Response.json({ id: review.id }, { status: 201 });
  } catch (error) {
    console.error('Error creating review:', error);
    return Response.json({ error: 'Failed to create review' }, { status: 500 });
  }
}
