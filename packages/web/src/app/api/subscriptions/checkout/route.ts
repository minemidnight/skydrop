import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/session';
import { SubscriptionService } from '@/lib/subscription';
import type { SubscriptionPlan } from '@/lib/stripe';

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { plan, type = 'user' } = await request.json();

    if (!plan || (type === 'user' && !['PRO', 'PLANNER'].includes(plan))) {
      return NextResponse.json(
        { error: 'Invalid subscription plan' },
        { status: 400 }
      );
    }

    // Check if user already has an active subscription
    const existingSubscription = await SubscriptionService.getUserSubscription(
      user.id
    );
    if (existingSubscription?.status === 'ACTIVE') {
      // Handle plan change
      if (existingSubscription.plan !== plan) {
        await SubscriptionService.updateSubscriptionPlan(
          user.id,
          plan as SubscriptionPlan
        );
        return NextResponse.json({
          success: true,
          message: 'Plan updated successfully',
        });
      }

      return NextResponse.json(
        { error: 'You already have an active subscription' },
        { status: 400 }
      );
    }

    // Create checkout session
    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:47200';
    const successUrl = `${baseUrl}/subscribe/success?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${baseUrl}/subscribe?canceled=true`;

    const checkoutUrl = await SubscriptionService.createCheckoutSession(
      user.id,
      plan as SubscriptionPlan,
      successUrl,
      cancelUrl
    );

    return NextResponse.json({ url: checkoutUrl });
  } catch (error) {
    console.error('Checkout error:', error);
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}
