import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/session';
import { stripe } from '@/lib/stripe';
import { prisma } from '@/server/db';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.redirect('/api/auth/login');
    }

    // Get user's subscription
    const subscription = await prisma.subscription.findUnique({
      where: { userId: user.id },
    });

    if (!subscription?.stripeCustomerId) {
      return NextResponse.redirect('/subscribe');
    }

    // Create portal session
    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:47200';
    const session = await stripe.billingPortal.sessions.create({
      customer: subscription.stripeCustomerId,
      return_url: `${baseUrl}/profile`,
    });

    return NextResponse.redirect(session.url);
  } catch (error) {
    console.error('Portal error:', error);
    return NextResponse.redirect('/profile');
  }
}
