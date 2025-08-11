import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { stripe, SUBSCRIPTION_PLANS } from '@/lib/stripe';
import { z } from 'zod';

const setupIntentSchema = z.object({
  plan: z.enum(['PRO', 'PLANNER']),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { plan } = setupIntentSchema.parse(body);

    const planConfig = SUBSCRIPTION_PLANS[plan];

    // Create or get Stripe customer
    let stripeCustomer: any;
    try {
      const customers = await stripe.customers.list({
        email: user.email,
        limit: 1,
      });

      if (customers.data.length > 0) {
        stripeCustomer = customers.data[0];
      } else {
        stripeCustomer = await stripe.customers.create({
          email: user.email,
          metadata: {
            userId: user.id,
          },
        });
      }
    } catch (error) {
      console.error('Error creating/finding customer:', error);
      return NextResponse.json(
        { error: 'Failed to create customer' },
        { status: 500 }
      );
    }

    // Create setup intent for future payments
    const setupIntent = await stripe.setupIntents.create({
      customer: stripeCustomer.id,
      payment_method_types: ['card'],
      usage: 'off_session',
      metadata: {
        userId: user.id,
        plan,
      },
    });

    return NextResponse.json({
      clientSecret: setupIntent.client_secret,
      customerId: stripeCustomer.id,
    });
  } catch (error) {
    console.error('Error creating setup intent:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create setup intent' },
      { status: 500 }
    );
  }
}
