import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';

export async function POST(req: NextRequest) {
  try {
    const { reviewId } = await req.json();
    if (!reviewId) {
      return NextResponse.json({ error: 'reviewId required' }, { status: 400 });
    }

    const ip = req.headers.get('x-forwarded-for') || 'local';

    await prisma.review.update({
      where: { id: reviewId },
      data: { reportCount: { increment: 1 } },
    });

    await prisma.auditLog.create({
      data: {
        action: 'REVIEW_REJECTED',
        resourceType: 'Review',
        resourceId: reviewId,
        metadata: { ip },
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Failed to report review:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
