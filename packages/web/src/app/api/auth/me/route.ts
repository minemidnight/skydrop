import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { SubscriptionService } from '@/lib/subscription';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const user = await getUser();

    if (!user) {
      return NextResponse.json({ user: null, subscription: null });
    }

    // Get user's subscription if they have one
    const subscription = null;
    // Temporarily disabled for build
    // try {
    //   subscription = await SubscriptionService.getUserSubscription(user.id);
    // } catch (error) {
    //   console.error('Error fetching subscription:', error);
    //   // Don't fail the whole request if subscription fetch fails
    // }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      },
      subscription,
    });
  } catch (error) {
    console.error('Auth me error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user data' },
      { status: 500 }
    );
  }
}
