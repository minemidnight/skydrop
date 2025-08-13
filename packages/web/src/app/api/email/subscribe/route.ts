import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/server/db';

const subscribeSchema = z.object({
  email: z.string().email(),
  source: z.string().optional(),
  magnet: z.string().optional(),
  tags: z.array(z.string()).optional(),
  list: z.enum(['general', 'operators', 'customers']).optional(),
  address: z
    .object({
      name: z.string().optional(),
      line1: z.string().optional(),
      line2: z.string().optional(),
      city: z.string().optional(),
      region: z.string().optional(),
      postal: z.string().optional(),
      country: z.string().optional(),
    })
    .optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, source, magnet, tags, list, address } =
      subscribeSchema.parse(body);

    // Temporarily disabled for build - will be implemented later
    console.log('Email subscription request:', {
      email,
      source,
      magnet,
      tags,
      list,
      address,
    });

    // TODO: Implement email subscription logic
    // - Add to database (store list and address for operator/customer segmentation)
    // - Add to external email service (Mailchimp, ConvertKit, etc.) with list mapping
    // - Record lead magnet conversion if applicable

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Email subscription error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid email address', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 });
  }
}

// Unsubscribe endpoint
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email');

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Temporarily disabled for build - will be implemented later
    console.log('Email unsubscribe request:', email);

    // TODO: Implement unsubscribe logic
    // - Update database record
    // - Remove from external email service

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Email unsubscribe error:', error);
    return NextResponse.json(
      { error: 'Failed to unsubscribe' },
      { status: 500 }
    );
  }
}
