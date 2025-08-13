import { NextResponse } from 'next/server';
import { prisma } from '@/server/db';
import { z } from 'zod';

const emailCaptureSchema = z.object({
  email: z.string().email(),
  source: z.string(),
  metadata: z.record(z.string(), z.any()).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, source, metadata } = emailCaptureSchema.parse(body);

    // Check if email already exists
    const existingSubscriber = await prisma.emailSubscriber.findUnique({
      where: { email },
    });

    if (existingSubscriber) {
      // Update metadata if subscriber exists
      await prisma.emailSubscriber.update({
        where: { email },
        data: {
          metadata: {
            ...((existingSubscriber.metadata as object) || {}),
            ...(metadata || {}),
            lastSource: source,
            lastActivity: new Date(),
          },
        },
      });
    } else {
      // Create new subscriber
      await prisma.emailSubscriber.create({
        data: {
          email,
          source,
          metadata: {
            ...metadata,
            subscribeDate: new Date(),
          },
        },
      });
    }

    // TODO: Send welcome email with resource download link
    // TODO: Add to email marketing platform (e.g., SendGrid, Mailchimp)

    return NextResponse.json({
      success: true,
      message: 'Successfully subscribed',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid email address' },
        { status: 400 }
      );
    }

    console.error('Email capture error:', error);
    return NextResponse.json(
      { error: 'Failed to capture email' },
      { status: 500 }
    );
  }
}
