import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/session';
import { SubscriptionService } from '@/lib/subscription';

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({
        hasActiveSubscription: false,
        plan: null,
        status: null,
      });
    }

    const subscription = await SubscriptionService.getUserSubscription(user.id);
    const hasActiveSubscription =
      await SubscriptionService.hasActiveSubscription(user.id);
    const hasPlannerAccess = await SubscriptionService.hasPlannerAccess(
      user.id
    );

    return NextResponse.json({
      hasActiveSubscription,
      hasPlannerAccess,
      plan: subscription?.plan || null,
      status: subscription?.status || null,
      currentPeriodEnd: subscription?.currentPeriodEnd || null,
      cancelAtPeriodEnd: subscription?.cancelAtPeriodEnd || false,
    });
  } catch (error) {
    console.error('Error fetching subscription status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch subscription status' },
      { status: 500 }
    );
  }
}
