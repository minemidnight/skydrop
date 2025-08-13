import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';

export async function POST(req: NextRequest) {
  try {
    const { reviewId } = await req.json();
    if (!reviewId) {
      return NextResponse.json({ error: 'reviewId required' }, { status: 400 });
    }

    // Simple rate-limit via audit table per IP and review per hour
    const ip = req.headers.get('x-forwarded-for') || 'local';
    const count = await prisma.auditLog.count({
      where: {
        action: 'REVIEW_APPROVED', // reuse enum bucket for now
        resourceId: reviewId,
        metadata: { path: ['ip'], equals: ip },
        createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
      },
    });
    if (count > 0) return NextResponse.json({ ok: true, rateLimited: true });

    await prisma.review.update({
      where: { id: reviewId },
      data: { helpfulCount: { increment: 1 } },
    });

    await prisma.auditLog.create({
      data: {
        action: 'REVIEW_APPROVED',
        resourceType: 'Review',
        resourceId: reviewId,
        metadata: { ip },
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Failed to mark helpful:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
