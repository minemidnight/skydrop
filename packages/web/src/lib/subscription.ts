// import { prisma } from '@/server/db'; // Temporarily disabled for build
import { stripe, SUBSCRIPTION_PLANS, type SubscriptionPlan } from './stripe';
import type { User } from '@prisma/client';
import { prisma } from '@/server/db';

// Temporary type definitions until Prisma client is properly generated
type SubscriptionStatus =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'PAST_DUE'
  | 'CANCELED'
  | 'UNPAID';

interface Subscription {
  id: string;
  userId: string;
  stripeCustomerId: string;
  stripeSubscriptionId?: string | null;
  status: SubscriptionStatus;
  plan: SubscriptionPlan;
  currentPeriodStart?: Date | null;
  currentPeriodEnd?: Date | null;
  cancelAtPeriodEnd: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class SubscriptionService {
  /**
   * Check if user has an active subscription
   */
  static async hasActiveSubscription(userId: string): Promise<boolean> {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    if (!subscription) return false;
    if (subscription.status !== 'ACTIVE') return false;

    const periodEnd: Date | null | undefined = subscription.currentPeriodEnd as
      | Date
      | null
      | undefined;
    if (periodEnd && periodEnd < new Date()) return false;

    return true;
  }

  /**
   * Get user's subscription details
   */
  static async getUserSubscription(
    userId: string
  ): Promise<Subscription | null> {
    const subscription = (await prisma.subscription.findUnique({
      where: { userId },
    })) as unknown as Subscription | null;

    return subscription;
  }

  /**
   * Check if user has access to premium features
   */
  static async hasPremiumAccess(userId: string): Promise<boolean> {
    const subscription = await this.getUserSubscription(userId);

    if (!subscription || subscription.status !== 'ACTIVE') {
      return false;
    }

    // Check if subscription is still valid
    if (
      subscription.currentPeriodEnd &&
      subscription.currentPeriodEnd < new Date()
    ) {
      return false;
    }

    return true;
  }

  /**
   * Check if user has planner access (highest tier)
   */
  static async hasPlannerAccess(userId: string): Promise<boolean> {
    const subscription = await this.getUserSubscription(userId);

    if (!subscription || subscription.status !== 'ACTIVE') {
      return false;
    }

    return subscription.plan === 'PLANNER';
  }

  /**
   * Create Stripe checkout session
   */
  static async createCheckoutSession(
    userId: string,
    plan: SubscriptionPlan,
    successUrl: string,
    cancelUrl: string
  ): Promise<string> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const planConfig = SUBSCRIPTION_PLANS[plan];

    const session = await stripe.checkout.sessions.create({
      customer_email: user.email,
      line_items: [
        {
          price: planConfig.priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        userId,
        plan,
      },
    });

    if (!session.url) {
      throw new Error('Failed to create checkout session');
    }

    return session.url;
  }

  /**
   * Create a Stripe customer and subscription
   */
  static async createSubscription(
    user: User,
    plan: SubscriptionPlan,
    paymentMethodId: string
  ): Promise<{ subscription: Subscription; clientSecret?: string }> {
    const planConfig = SUBSCRIPTION_PLANS[plan];

    // Create or get Stripe customer
    let stripeCustomer;
    const existingSubscription = await prisma.subscription.findUnique({
      where: { userId: user.id },
    });

    if (existingSubscription?.stripeCustomerId) {
      stripeCustomer = await stripe.customers.retrieve(
        existingSubscription.stripeCustomerId
      );
    } else {
      stripeCustomer = await stripe.customers.create({
        email: user.email,
        metadata: {
          userId: user.id,
        },
      });
    }

    // Attach payment method to customer
    await stripe.paymentMethods.attach(paymentMethodId, {
      customer: stripeCustomer.id,
    });

    // Set as default payment method
    await stripe.customers.update(stripeCustomer.id, {
      invoice_settings: {
        default_payment_method: paymentMethodId,
      },
    });

    // Create Stripe subscription
    const stripeSubscription = await stripe.subscriptions.create({
      customer: stripeCustomer.id,
      items: [{ price: planConfig.priceId }],
      payment_behavior: 'default_incomplete',
      payment_settings: { save_default_payment_method: 'on_subscription' },
      expand: ['latest_invoice.payment_intent'],
      metadata: {
        userId: user.id,
        plan,
      },
    });

    // Create or update subscription in database
    const subscription = await prisma.subscription.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        stripeCustomerId: stripeCustomer.id,
        stripeSubscriptionId: stripeSubscription.id,
        status: 'INACTIVE', // Will be updated by webhook
        plan,
        currentPeriodStart: new Date(
          (stripeSubscription as any).current_period_start * 1000
        ),
        currentPeriodEnd: new Date(
          (stripeSubscription as any).current_period_end * 1000
        ),
      },
      update: {
        stripeCustomerId: stripeCustomer.id,
        stripeSubscriptionId: stripeSubscription.id,
        plan,
        currentPeriodStart: new Date(
          (stripeSubscription as any).current_period_start * 1000
        ),
        currentPeriodEnd: new Date(
          (stripeSubscription as any).current_period_end * 1000
        ),
      },
    });

    // Get client secret for payment confirmation
    const invoice = stripeSubscription.latest_invoice as any;
    const paymentIntent = invoice?.payment_intent;

    return {
      subscription,
      clientSecret: paymentIntent?.client_secret,
    };
  }

  /**
   * Cancel subscription
   */
  static async cancelSubscription(
    userId: string,
    cancelAtPeriodEnd = true
  ): Promise<void> {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    if (!subscription?.stripeSubscriptionId) {
      throw new Error('No active subscription found');
    }

    if (cancelAtPeriodEnd) {
      // Cancel at period end
      await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: true,
      });

      await prisma.subscription.update({
        where: { userId },
        data: { cancelAtPeriodEnd: true },
      });
    } else {
      // Cancel immediately
      await stripe.subscriptions.cancel(subscription.stripeSubscriptionId);

      await prisma.subscription.update({
        where: { userId },
        data: {
          status: 'CANCELED',
          cancelAtPeriodEnd: false,
        },
      });
    }
  }

  /**
   * Reactivate a canceled subscription
   */
  static async reactivateSubscription(userId: string): Promise<void> {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    if (!subscription?.stripeSubscriptionId) {
      throw new Error('No subscription found');
    }

    // Remove cancel_at_period_end flag
    await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      cancel_at_period_end: false,
    });

    await prisma.subscription.update({
      where: { userId },
      data: { cancelAtPeriodEnd: false },
    });
  }

  /**
   * Update subscription plan
   */
  static async updateSubscriptionPlan(
    userId: string,
    newPlan: SubscriptionPlan
  ): Promise<void> {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    if (!subscription?.stripeSubscriptionId) {
      throw new Error('No active subscription found');
    }

    const newPlanConfig = SUBSCRIPTION_PLANS[newPlan];

    // Get current subscription from Stripe
    const stripeSubscription = await stripe.subscriptions.retrieve(
      subscription.stripeSubscriptionId
    );

    // Update subscription item
    await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      items: [
        {
          id: stripeSubscription.items?.data?.[0]?.id,
          price: newPlanConfig.priceId,
        },
      ],
      proration_behavior: 'create_prorations',
    });

    // Update in database
    await prisma.subscription.update({
      where: { userId },
      data: { plan: newPlan },
    });
  }

  /**
   * Handle Stripe webhook events
   */
  static async handleWebhookEvent(event: any): Promise<void> {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await this.handleSubscriptionUpdate(event.data.object);
        break;

      case 'customer.subscription.deleted':
        await this.handleSubscriptionDeleted(event.data.object);
        break;

      case 'invoice.payment_succeeded':
        await this.handlePaymentSucceeded(event.data.object);
        break;

      case 'invoice.payment_failed':
        await this.handlePaymentFailed(event.data.object);
        break;
    }
  }

  private static async handleSubscriptionUpdate(
    stripeSubscription: any
  ): Promise<void> {
    const userId = stripeSubscription.metadata?.userId;
    if (!userId) return;

    const status = this.mapStripeStatus(stripeSubscription.status);

    await prisma.subscription.update({
      where: { userId },
      data: {
        status,
        currentPeriodStart: new Date(
          (stripeSubscription as any).current_period_start * 1000
        ),
        currentPeriodEnd: new Date(
          (stripeSubscription as any).current_period_end * 1000
        ),
        cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
      },
    });
  }

  private static async handleSubscriptionDeleted(
    stripeSubscription: any
  ): Promise<void> {
    const userId = stripeSubscription.metadata?.userId;
    if (!userId) return;

    await prisma.subscription.update({
      where: { userId },
      data: {
        status: 'CANCELED',
        cancelAtPeriodEnd: false,
      },
    });
  }

  private static async handlePaymentSucceeded(invoice: any): Promise<void> {
    const subscriptionId = invoice.subscription;
    if (!subscriptionId) return;

    const subscription = await prisma.subscription.findFirst({
      where: { stripeSubscriptionId: subscriptionId },
    });

    if (!subscription) return;

    // Record payment
    await prisma.payment.create({
      data: {
        subscriptionId: subscription.id,
        stripePaymentId: invoice.payment_intent,
        amount: invoice.amount_paid,
        currency: invoice.currency,
        status: 'SUCCEEDED',
      },
    });
  }

  private static async handlePaymentFailed(invoice: any): Promise<void> {
    const subscriptionId = invoice.subscription;
    if (!subscriptionId) return;

    const subscription = await prisma.subscription.findFirst({
      where: { stripeSubscriptionId: subscriptionId },
    });

    if (!subscription) return;

    // Update subscription status
    await prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: 'PAST_DUE' },
    });

    // Record failed payment
    await prisma.payment.create({
      data: {
        subscriptionId: subscription.id,
        stripePaymentId: invoice.payment_intent || `failed_${Date.now()}`,
        amount: invoice.amount_due,
        currency: invoice.currency,
        status: 'FAILED',
      },
    });
  }

  private static mapStripeStatus(stripeStatus: string): SubscriptionStatus {
    switch (stripeStatus) {
      case 'active':
        return 'ACTIVE';
      case 'past_due':
        return 'PAST_DUE';
      case 'canceled':
      case 'cancelled':
        return 'CANCELED';
      case 'unpaid':
        return 'UNPAID';
      default:
        return 'INACTIVE';
    }
  }
}
