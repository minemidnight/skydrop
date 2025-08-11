import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { SubscriptionService } from '@/lib/subscription';
import { z } from 'zod';

const checkoutSchema = z.object({
  plan: z.enum(['PRO', 'PLANNER']),
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { plan, successUrl, cancelUrl } = checkoutSchema.parse(body);

    const checkoutUrl = await SubscriptionService.createCheckoutSession(
      user.id,
      plan,
      successUrl,
      cancelUrl
    );

    return NextResponse.json({ url: checkoutUrl });
  } catch (error) {
    console.error('Error creating checkout session:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}
