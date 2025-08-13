import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';
import { reviewSchema } from '@/lib/validation';
import { getCurrentUser } from '@/lib/session';

// GET /api/reviews - List approved reviews for a dropzone
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const dropzoneId = url.searchParams.get('dropzoneId');

    if (!dropzoneId) {
      return NextResponse.json(
        { error: 'dropzoneId parameter is required' },
        { status: 400 }
      );
    }

    const reviews = await prisma.review.findMany({
      where: { dropzoneId, isApproved: true },
      include: { user: { select: { email: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(
      { reviews },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      }
    );
  } catch (error) {
    console.error('Error fetching reviews:', error);
    return NextResponse.json(
      { error: 'Failed to fetch reviews' },
      { status: 500 }
    );
  }
}

// POST /api/reviews - Create a new review (supports form-data or JSON)
export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';
    let payload: any = {};
    if (contentType.includes('form-data')) {
      const formData = await req.formData();
      payload = Object.fromEntries(formData.entries());
    } else {
      payload = await req.json();
    }

    const parsed = reviewSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid review' }, { status: 400 });
    }

    const user = await getCurrentUser();

    await prisma.review.create({
      data: {
        dropzoneId: parsed.data.dropzoneId,
        rating: parsed.data.rating,
        title: (payload.title as string) || null,
        content: (payload.content as string) || null,
        isAnonymous: Boolean(parsed.data.isAnonymous),
        isApproved: false,
        userId: user?.id || null,
      },
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error('Failed to submit review:', error);
    return NextResponse.json(
      { error: 'Failed to submit review' },
      { status: 500 }
    );
  }
}
