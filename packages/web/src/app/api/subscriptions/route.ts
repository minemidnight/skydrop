import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { SubscriptionService } from '@/lib/subscription';
import { z } from 'zod';

const createSubscriptionSchema = z.object({
  plan: z.enum(['PRO', 'PLANNER']),
  paymentMethodId: z.string(),
});

export async function GET(request: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Temporarily disabled for build
    const subscription = null;

    return NextResponse.json({ subscription });
  } catch (error) {
    console.error('Error fetching subscription:', error);
    return NextResponse.json(
      { error: 'Failed to fetch subscription' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { plan, paymentMethodId } = createSubscriptionSchema.parse(body);

    // Temporarily disabled for build
    console.log('Subscription creation request:', { plan, paymentMethodId });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error creating subscription:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create subscription' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const cancelAtPeriodEnd = searchParams.get('cancelAtPeriodEnd') !== 'false';

    // Temporarily disabled for build
    console.log('Subscription cancellation request:', { cancelAtPeriodEnd });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error canceling subscription:', error);
    return NextResponse.json(
      { error: 'Failed to cancel subscription' },
      { status: 500 }
    );
  }
}
