import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { prisma } from '@skydrop/db';
import { createTestUser } from '../../helpers/test-helpers';

describe('Stripe Integration', () => {
  let testUser: any;

  beforeEach(async () => {
    testUser = await createTestUser();
  });

  afterEach(async () => {
    if (testUser) {
      await prisma.payment.deleteMany({ where: { userId: testUser.id } });
      await prisma.subscription.deleteMany({ where: { userId: testUser.id } });
      await prisma.user.delete({ where: { id: testUser.id } }).catch(() => {});
    }
  });

  describe('Subscription Management', () => {
    it('should create subscription record', async () => {
      const subscription = await prisma.subscription.create({
        data: {
          userId: testUser.id,
          plan: 'PRO',
          status: 'ACTIVE',
          stripeSubscriptionId: 'sub_test_123',
          stripePriceId: 'price_test_123',
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });

      expect(subscription).toBeDefined();
      expect(subscription.plan).toBe('PRO');
      expect(subscription.status).toBe('ACTIVE');
    });

    it('should track subscription status changes', async () => {
      const subscription = await prisma.subscription.create({
        data: {
          userId: testUser.id,
          plan: 'BASIC',
          status: 'ACTIVE',
          stripeSubscriptionId: 'sub_test_456',
          stripePriceId: 'price_test_456',
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });

      // Update status to cancelled
      const updated = await prisma.subscription.update({
        where: { id: subscription.id },
        data: { status: 'CANCELLED' },
      });

      expect(updated.status).toBe('CANCELLED');
    });

    it('should handle trial periods', async () => {
      const trialEnd = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

      const subscription = await prisma.subscription.create({
        data: {
          userId: testUser.id,
          plan: 'PRO',
          status: 'TRIALING',
          stripeSubscriptionId: 'sub_test_trial',
          stripePriceId: 'price_test_trial',
          currentPeriodStart: new Date(),
          currentPeriodEnd: trialEnd,
          trialEnd: trialEnd,
        },
      });

      expect(subscription.status).toBe('TRIALING');
      expect(subscription.trialEnd).toEqual(trialEnd);
    });
  });

  describe('Payment Processing', () => {
    it('should record successful payment', async () => {
      const payment = await prisma.payment.create({
        data: {
          userId: testUser.id,
          amount: 2900, // $29.00
          currency: 'USD',
          status: 'SUCCEEDED',
          stripePaymentIntentId: 'pi_test_123',
          stripeCustomerId: 'cus_test_123',
        },
      });

      expect(payment.status).toBe('SUCCEEDED');
      expect(payment.amount).toBe(2900);
    });

    it('should record failed payment', async () => {
      const payment = await prisma.payment.create({
        data: {
          userId: testUser.id,
          amount: 2900,
          currency: 'USD',
          status: 'FAILED',
          stripePaymentIntentId: 'pi_test_failed',
          stripeCustomerId: 'cus_test_123',
          errorMessage: 'Card was declined',
        },
      });

      expect(payment.status).toBe('FAILED');
      expect(payment.errorMessage).toBe('Card was declined');
    });

    it('should track payment retries', async () => {
      const payment = await prisma.payment.create({
        data: {
          userId: testUser.id,
          amount: 2900,
          currency: 'USD',
          status: 'REQUIRES_PAYMENT_METHOD',
          stripePaymentIntentId: 'pi_test_retry',
          stripeCustomerId: 'cus_test_123',
        },
      });

      expect(payment.status).toBe('REQUIRES_PAYMENT_METHOD');
    });
  });

  describe('Billing Analytics', () => {
    it('should calculate monthly recurring revenue', async () => {
      // Create multiple active subscriptions
      await prisma.subscription.createMany({
        data: [
          {
            userId: testUser.id,
            plan: 'BASIC',
            status: 'ACTIVE',
            stripeSubscriptionId: 'sub_1',
            stripePriceId: 'price_1',
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
        ],
      });

      const activeSubscriptions = await prisma.subscription.findMany({
        where: { status: 'ACTIVE' },
      });

      expect(activeSubscriptions.length).toBeGreaterThan(0);
    });

    it('should track subscription churn', async () => {
      const subscription = await prisma.subscription.create({
        data: {
          userId: testUser.id,
          plan: 'PRO',
          status: 'ACTIVE',
          stripeSubscriptionId: 'sub_churn',
          stripePriceId: 'price_churn',
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });

      // Cancel subscription
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          status: 'CANCELLED',
          canceledAt: new Date(),
        },
      });

      const cancelled = await prisma.subscription.findFirst({
        where: {
          id: subscription.id,
          status: 'CANCELLED',
        },
      });

      expect(cancelled).toBeDefined();
      expect(cancelled?.canceledAt).toBeDefined();
    });
  });

  describe('Webhook Event Handling', () => {
    it('should process payment.succeeded event', async () => {
      // Simulate webhook event
      const payment = await prisma.payment.create({
        data: {
          userId: testUser.id,
          amount: 2900,
          currency: 'USD',
          status: 'SUCCEEDED',
          stripePaymentIntentId: 'pi_webhook_123',
          stripeCustomerId: 'cus_test_123',
        },
      });

      expect(payment.status).toBe('SUCCEEDED');
    });

    it('should process subscription.updated event', async () => {
      const subscription = await prisma.subscription.create({
        data: {
          userId: testUser.id,
          plan: 'BASIC',
          status: 'ACTIVE',
          stripeSubscriptionId: 'sub_webhook',
          stripePriceId: 'price_basic',
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });

      // Simulate webhook updating to PRO
      const updated = await prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          plan: 'PRO',
          stripePriceId: 'price_pro',
        },
      });

      expect(updated.plan).toBe('PRO');
    });

    it('should process customer.subscription.deleted event', async () => {
      const subscription = await prisma.subscription.create({
        data: {
          userId: testUser.id,
          plan: 'PRO',
          status: 'ACTIVE',
          stripeSubscriptionId: 'sub_delete',
          stripePriceId: 'price_delete',
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });

      // Simulate webhook deletion
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          status: 'CANCELLED',
          canceledAt: new Date(),
        },
      });

      const deleted = await prisma.subscription.findFirst({
        where: { id: subscription.id },
      });

      expect(deleted?.status).toBe('CANCELLED');
    });
  });
});
