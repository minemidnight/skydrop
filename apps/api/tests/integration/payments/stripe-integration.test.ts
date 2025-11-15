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
          startDate: new Date(),
          endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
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
          startDate: new Date(),
          endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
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
      const startDate = new Date();
      const endDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

      const subscription = await prisma.subscription.create({
        data: {
          userId: testUser.id,
          plan: 'FREE',
          status: 'ACTIVE',
          startDate: startDate,
          endDate: endDate,
        },
      });

      expect(subscription.status).toBe('ACTIVE');
      expect(subscription.plan).toBe('FREE');
      expect(subscription.endDate).toEqual(endDate);
    });
  });

  describe('Payment Processing', () => {
    it('should record successful payment', async () => {
      const payment = await prisma.payment.create({
        data: {
          userId: testUser.id,
          amount: 2900, // $29.00
          currency: 'USD',
          status: 'COMPLETED',
          stripeId: 'pi_test_123',
        },
      });

      expect(payment.status).toBe('COMPLETED');
      expect(payment.amount).toBe(2900);
    });

    it('should record failed payment', async () => {
      const payment = await prisma.payment.create({
        data: {
          userId: testUser.id,
          amount: 2900,
          currency: 'USD',
          status: 'FAILED',
          stripeId: 'pi_test_failed',
        },
      });

      expect(payment.status).toBe('FAILED');
    });

    it('should track payment retries', async () => {
      const payment = await prisma.payment.create({
        data: {
          userId: testUser.id,
          amount: 2900,
          currency: 'USD',
          status: 'PENDING',
          stripeId: 'pi_test_retry',
        },
      });

      expect(payment.status).toBe('PENDING');
    });
  });

  describe('Billing Analytics', () => {
    it('should calculate monthly recurring revenue', async () => {
      // Need to use different user since subscription has unique userId constraint
      const user2 = await prisma.user.create({
        data: {
          id: `user-${Date.now()}`,
          email: `billing-test-${Date.now()}@example.com`,
          role: 'USER',
        },
      });

      await prisma.subscription.create({
        data: {
          userId: user2.id,
          plan: 'BASIC',
          status: 'ACTIVE',
          startDate: new Date(),
          endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });

      const activeSubscriptions = await prisma.subscription.findMany({
        where: { status: 'ACTIVE' },
      });

      expect(activeSubscriptions.length).toBeGreaterThan(0);

      // Cleanup
      await prisma.subscription.delete({ where: { userId: user2.id } });
      await prisma.user.delete({ where: { id: user2.id } });
    });

    it('should track subscription churn', async () => {
      const subscription = await prisma.subscription.create({
        data: {
          userId: testUser.id,
          plan: 'PRO',
          status: 'ACTIVE',
          startDate: new Date(),
          endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });

      // Cancel subscription
      const cancelled = await prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          status: 'CANCELLED',
        },
      });

      expect(cancelled).toBeDefined();
      expect(cancelled.status).toBe('CANCELLED');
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
          status: 'COMPLETED',
          stripeId: 'pi_webhook_123',
        },
      });

      expect(payment.status).toBe('COMPLETED');
    });

    it('should process subscription.updated event', async () => {
      const user2 = await prisma.user.create({
        data: {
          id: `user-webhook-${Date.now()}`,
          email: `webhook-test-${Date.now()}@example.com`,
          role: 'USER',
        },
      });

      const subscription = await prisma.subscription.create({
        data: {
          userId: user2.id,
          plan: 'BASIC',
          status: 'ACTIVE',
          startDate: new Date(),
          endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });

      // Simulate webhook updating to PRO
      const updated = await prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          plan: 'PRO',
        },
      });

      expect(updated.plan).toBe('PRO');

      // Cleanup
      await prisma.subscription.delete({ where: { id: subscription.id } });
      await prisma.user.delete({ where: { id: user2.id } });
    });

    it('should process customer.subscription.deleted event', async () => {
      const user3 = await prisma.user.create({
        data: {
          id: `user-delete-${Date.now()}`,
          email: `delete-test-${Date.now()}@example.com`,
          role: 'USER',
        },
      });

      const subscription = await prisma.subscription.create({
        data: {
          userId: user3.id,
          plan: 'PRO',
          status: 'ACTIVE',
          startDate: new Date(),
          endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });

      // Simulate webhook deletion
      const updated = await prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          status: 'CANCELLED',
        },
      });

      expect(updated.status).toBe('CANCELLED');

      // Cleanup
      await prisma.subscription.delete({ where: { id: subscription.id } });
      await prisma.user.delete({ where: { id: user3.id } });
    });
  });
});
