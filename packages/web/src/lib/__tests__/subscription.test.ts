import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SubscriptionService } from '../subscription';

// Mock Prisma
const mockPrisma = {
  subscription: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    upsert: vi.fn(),
    findFirst: vi.fn(),
  },
  user: {
    findUnique: vi.fn(),
  },
  payment: {
    create: vi.fn(),
  },
};

vi.mock('@/server/db', () => ({
  prisma: mockPrisma,
}));

// Mock Stripe
const mockStripe = {
  customers: {
    create: vi.fn(),
    retrieve: vi.fn(),
    update: vi.fn(),
  },
  subscriptions: {
    create: vi.fn(),
    update: vi.fn(),
    cancel: vi.fn(),
    retrieve: vi.fn(),
  },
  checkout: {
    sessions: {
      create: vi.fn(),
    },
  },
  billingPortal: {
    sessions: {
      create: vi.fn(),
    },
  },
  paymentMethods: {
    attach: vi.fn(),
  },
  webhooks: {
    constructEvent: vi.fn(),
  },
};

vi.mock('../stripe', () => {
  const mockStripeInstance = {
    customers: {
      create: vi.fn(),
      retrieve: vi.fn(),
      update: vi.fn(),
    },
    subscriptions: {
      create: vi.fn(),
      update: vi.fn(),
      cancel: vi.fn(),
      retrieve: vi.fn(),
    },
    checkout: {
      sessions: {
        create: vi.fn(),
      },
    },
    billingPortal: {
      sessions: {
        create: vi.fn(),
      },
    },
    paymentMethods: {
      attach: vi.fn(),
    },
    webhooks: {
      constructEvent: vi.fn(),
    },
  };

  return {
    stripe: mockStripeInstance,
    SUBSCRIPTION_PLANS: {
      PRO: {
        priceId: 'price_pro_test',
        name: 'SkyDrop Pro',
        price: 999,
      },
      PLANNER: {
        priceId: 'price_planner_test',
        name: 'Trip Planner',
        price: 1999,
      },
    },
  };
});

describe('SubscriptionService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('hasActiveSubscription', () => {
    it('should return true when user has active subscription', async () => {
      mockPrisma.subscription.findUnique.mockResolvedValue({
        id: 'sub_123',
        userId: 'user_123',
        status: 'ACTIVE',
        plan: 'PRO',
      });

      const result =
        await SubscriptionService.hasActiveSubscription('user_123');

      expect(mockPrisma.subscription.findUnique).toHaveBeenCalledWith({
        where: { userId: 'user_123' },
      });
      expect(result).toBe(true);
    });

    it('should return false when user has inactive subscription', async () => {
      mockPrisma.subscription.findUnique.mockResolvedValue({
        id: 'sub_123',
        userId: 'user_123',
        status: 'CANCELED',
        plan: 'PRO',
      });

      const result =
        await SubscriptionService.hasActiveSubscription('user_123');
      expect(result).toBe(false);
    });

    it('should return false when user has no subscription', async () => {
      mockPrisma.subscription.findUnique.mockResolvedValue(null);

      const result =
        await SubscriptionService.hasActiveSubscription('user_123');
      expect(result).toBe(false);
    });

    it('should handle database errors gracefully', async () => {
      mockPrisma.subscription.findUnique.mockRejectedValue(
        new Error('Database error')
      );

      await expect(
        SubscriptionService.hasActiveSubscription('user_123')
      ).rejects.toThrow('Database error');
    });
  });

  describe('getUserSubscription', () => {
    it('should return subscription data for existing user', async () => {
      const mockSubscription = {
        id: 'sub_123',
        userId: 'user_123',
        status: 'ACTIVE',
        plan: 'PRO',
        stripeCustomerId: 'cus_123',
        currentPeriodEnd: new Date('2024-12-31'),
      };

      mockPrisma.subscription.findUnique.mockResolvedValue(mockSubscription);

      const result = await SubscriptionService.getUserSubscription('user_123');

      expect(mockPrisma.subscription.findUnique).toHaveBeenCalledWith({
        where: { userId: 'user_123' },
      });
      expect(result).toEqual(mockSubscription);
    });

    it('should return null for non-existent subscription', async () => {
      mockPrisma.subscription.findUnique.mockResolvedValue(null);

      const result = await SubscriptionService.getUserSubscription('user_123');
      expect(result).toBeNull();
    });
  });

  describe('createCheckoutSession', () => {
    const mockUser = {
      id: 'user_123',
      email: 'test@example.com',
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
      role: 'USER' as const,
      lastLogin: null,
    };

    beforeEach(() => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockStripe.checkout.sessions.create.mockResolvedValue({
        id: 'cs_123',
        url: 'https://checkout.stripe.com/pay/cs_123',
      });
    });

    it('should create checkout session for PRO plan', async () => {
      const result = await SubscriptionService.createCheckoutSession(
        'user_123',
        'PRO',
        'https://example.com/success',
        'https://example.com/cancel'
      );

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'user_123' },
      });

      expect(mockStripe.checkout.sessions.create).toHaveBeenCalledWith({
        customer_email: 'test@example.com',
        line_items: [
          {
            price: 'price_pro_test',
            quantity: 1,
          },
        ],
        mode: 'subscription',
        success_url: 'https://example.com/success',
        cancel_url: 'https://example.com/cancel',
        metadata: {
          userId: 'user_123',
          plan: 'PRO',
        },
      });

      expect(result).toBe('https://checkout.stripe.com/pay/cs_123');
    });

    it('should create checkout session for PLANNER plan', async () => {
      await SubscriptionService.createCheckoutSession(
        'user_123',
        'PLANNER',
        'https://example.com/success',
        'https://example.com/cancel'
      );

      expect(mockStripe.checkout.sessions.create).toHaveBeenCalledWith(
        expect.objectContaining({
          line_items: [
            {
              price: 'price_planner_test',
              quantity: 1,
            },
          ],
          metadata: {
            userId: 'user_123',
            plan: 'PLANNER',
          },
        })
      );
    });

    it('should throw error when user not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(
        SubscriptionService.createCheckoutSession(
          'nonexistent',
          'PRO',
          'https://example.com/success',
          'https://example.com/cancel'
        )
      ).rejects.toThrow('User not found');
    });

    it('should throw error when Stripe session creation fails', async () => {
      mockStripe.checkout.sessions.create.mockResolvedValue({ url: null });

      await expect(
        SubscriptionService.createCheckoutSession(
          'user_123',
          'PRO',
          'https://example.com/success',
          'https://example.com/cancel'
        )
      ).rejects.toThrow('Failed to create checkout session');
    });

    it('should handle Stripe API errors', async () => {
      mockStripe.checkout.sessions.create.mockRejectedValue(
        new Error('Stripe API error')
      );

      await expect(
        SubscriptionService.createCheckoutSession(
          'user_123',
          'PRO',
          'https://example.com/success',
          'https://example.com/cancel'
        )
      ).rejects.toThrow('Stripe API error');
    });
  });

  describe('createSubscription', () => {
    const mockUser = {
      id: 'user_123',
      email: 'test@example.com',
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
      role: 'USER' as const,
      lastLogin: null,
    };

    const mockStripeCustomer = {
      id: 'cus_123',
    };

    const mockStripeSubscription = {
      id: 'sub_stripe_123',
      current_period_start: 1640995200, // 2022-01-01
      current_period_end: 1643673600, // 2022-02-01
      latest_invoice: {
        payment_intent: {
          client_secret: 'pi_123_secret_456',
        },
      },
    };

    beforeEach(() => {
      mockStripe.customers.create.mockResolvedValue(mockStripeCustomer);
      mockStripe.paymentMethods.attach.mockResolvedValue({});
      mockStripe.customers.update.mockResolvedValue({});
      mockStripe.subscriptions.create.mockResolvedValue(mockStripeSubscription);
      mockPrisma.subscription.findUnique.mockResolvedValue(null);
      mockPrisma.subscription.upsert.mockResolvedValue({
        id: 'sub_123',
        userId: 'user_123',
        plan: 'PRO',
      });
    });

    it('should create new subscription successfully', async () => {
      const result = await SubscriptionService.createSubscription(
        mockUser,
        'PRO',
        'pm_123'
      );

      expect(mockStripe.customers.create).toHaveBeenCalledWith({
        email: 'test@example.com',
        metadata: {
          userId: 'user_123',
        },
      });

      expect(mockStripe.paymentMethods.attach).toHaveBeenCalledWith('pm_123', {
        customer: 'cus_123',
      });

      expect(mockStripe.subscriptions.create).toHaveBeenCalledWith({
        customer: 'cus_123',
        items: [{ price: 'price_pro_test' }],
        payment_behavior: 'default_incomplete',
        payment_settings: { save_default_payment_method: 'on_subscription' },
        expand: ['latest_invoice.payment_intent'],
        metadata: {
          userId: 'user_123',
          plan: 'PRO',
        },
      });

      expect(result).toEqual({
        subscription: expect.objectContaining({
          id: 'sub_123',
          userId: 'user_123',
          plan: 'PRO',
        }),
        clientSecret: 'pi_123_secret_456',
      });
    });

    it('should reuse existing Stripe customer', async () => {
      mockPrisma.subscription.findUnique.mockResolvedValue({
        stripeCustomerId: 'cus_existing',
      });
      mockStripe.customers.retrieve.mockResolvedValue({ id: 'cus_existing' });

      await SubscriptionService.createSubscription(mockUser, 'PRO', 'pm_123');

      expect(mockStripe.customers.create).not.toHaveBeenCalled();
      expect(mockStripe.customers.retrieve).toHaveBeenCalledWith(
        'cus_existing'
      );
    });

    it('should handle payment method attachment failure', async () => {
      mockStripe.paymentMethods.attach.mockRejectedValue(
        new Error('Payment method error')
      );

      await expect(
        SubscriptionService.createSubscription(mockUser, 'PRO', 'pm_123')
      ).rejects.toThrow('Payment method error');
    });
  });

  describe('cancelSubscription', () => {
    const mockSubscription = {
      id: 'sub_123',
      stripeSubscriptionId: 'sub_stripe_123',
    };

    beforeEach(() => {
      mockPrisma.subscription.findUnique.mockResolvedValue(mockSubscription);
      mockStripe.subscriptions.update.mockResolvedValue({});
      mockStripe.subscriptions.cancel.mockResolvedValue({});
      mockPrisma.subscription.update.mockResolvedValue({});
    });

    it('should cancel subscription at period end by default', async () => {
      await SubscriptionService.cancelSubscription('user_123');

      expect(mockStripe.subscriptions.update).toHaveBeenCalledWith(
        'sub_stripe_123',
        {
          cancel_at_period_end: true,
        }
      );

      expect(mockPrisma.subscription.update).toHaveBeenCalledWith({
        where: { userId: 'user_123' },
        data: { cancelAtPeriodEnd: true },
      });
    });

    it('should cancel subscription immediately when requested', async () => {
      await SubscriptionService.cancelSubscription('user_123', false);

      expect(mockStripe.subscriptions.cancel).toHaveBeenCalledWith(
        'sub_stripe_123'
      );

      expect(mockPrisma.subscription.update).toHaveBeenCalledWith({
        where: { userId: 'user_123' },
        data: {
          status: 'CANCELED',
          cancelAtPeriodEnd: false,
        },
      });
    });

    it('should throw error when no subscription found', async () => {
      mockPrisma.subscription.findUnique.mockResolvedValue(null);

      await expect(
        SubscriptionService.cancelSubscription('user_123')
      ).rejects.toThrow('No active subscription found');
    });

    it('should throw error when no Stripe subscription ID', async () => {
      mockPrisma.subscription.findUnique.mockResolvedValue({
        id: 'sub_123',
        stripeSubscriptionId: null,
      });

      await expect(
        SubscriptionService.cancelSubscription('user_123')
      ).rejects.toThrow('No active subscription found');
    });
  });

  describe('handleWebhookEvent', () => {
    it('should handle subscription.created event', async () => {
      const mockEvent = {
        type: 'customer.subscription.created',
        data: {
          object: {
            id: 'sub_stripe_123',
            status: 'active',
            current_period_start: 1640995200,
            current_period_end: 1643673600,
            cancel_at_period_end: false,
            metadata: { userId: 'user_123' },
          },
        },
      };

      mockPrisma.subscription.update.mockResolvedValue({});

      await SubscriptionService.handleWebhookEvent(mockEvent);

      expect(mockPrisma.subscription.update).toHaveBeenCalledWith({
        where: { userId: 'user_123' },
        data: {
          status: 'ACTIVE',
          currentPeriodStart: new Date(1640995200 * 1000),
          currentPeriodEnd: new Date(1643673600 * 1000),
          cancelAtPeriodEnd: false,
        },
      });
    });

    it('should handle subscription.deleted event', async () => {
      const mockEvent = {
        type: 'customer.subscription.deleted',
        data: {
          object: {
            metadata: { userId: 'user_123' },
          },
        },
      };

      mockPrisma.subscription.update.mockResolvedValue({});

      await SubscriptionService.handleWebhookEvent(mockEvent);

      expect(mockPrisma.subscription.update).toHaveBeenCalledWith({
        where: { userId: 'user_123' },
        data: {
          status: 'CANCELED',
          cancelAtPeriodEnd: false,
        },
      });
    });

    it('should handle invoice.payment_succeeded event', async () => {
      const mockEvent = {
        type: 'invoice.payment_succeeded',
        data: {
          object: {
            subscription: 'sub_stripe_123',
            payment_intent: 'pi_123',
            amount_paid: 999,
            currency: 'usd',
          },
        },
      };

      mockPrisma.subscription.findFirst.mockResolvedValue({
        id: 'sub_123',
      });
      mockPrisma.payment.create.mockResolvedValue({});

      await SubscriptionService.handleWebhookEvent(mockEvent);

      expect(mockPrisma.payment.create).toHaveBeenCalledWith({
        data: {
          subscriptionId: 'sub_123',
          stripePaymentId: 'pi_123',
          amount: 999,
          currency: 'usd',
          status: 'SUCCEEDED',
        },
      });
    });

    it('should handle invoice.payment_failed event', async () => {
      const mockEvent = {
        type: 'invoice.payment_failed',
        data: {
          object: {
            subscription: 'sub_stripe_123',
            payment_intent: 'pi_123',
            amount_due: 999,
            currency: 'usd',
          },
        },
      };

      mockPrisma.subscription.findFirst.mockResolvedValue({
        id: 'sub_123',
      });
      mockPrisma.subscription.update.mockResolvedValue({});
      mockPrisma.payment.create.mockResolvedValue({});

      await SubscriptionService.handleWebhookEvent(mockEvent);

      expect(mockPrisma.subscription.update).toHaveBeenCalledWith({
        where: { id: 'sub_123' },
        data: { status: 'PAST_DUE' },
      });

      expect(mockPrisma.payment.create).toHaveBeenCalledWith({
        data: {
          subscriptionId: 'sub_123',
          stripePaymentId: 'pi_123',
          amount: 999,
          currency: 'usd',
          status: 'FAILED',
        },
      });
    });

    it('should ignore events without userId metadata', async () => {
      const mockEvent = {
        type: 'customer.subscription.created',
        data: {
          object: {
            metadata: {},
          },
        },
      };

      await SubscriptionService.handleWebhookEvent(mockEvent);

      expect(mockPrisma.subscription.update).not.toHaveBeenCalled();
    });
  });

  describe('mapStripeStatus', () => {
    it('should map Stripe statuses correctly', () => {
      // Access private method for testing
      const mapStripeStatus = (SubscriptionService as any).mapStripeStatus;

      expect(mapStripeStatus('active')).toBe('ACTIVE');
      expect(mapStripeStatus('past_due')).toBe('PAST_DUE');
      expect(mapStripeStatus('canceled')).toBe('CANCELED');
      expect(mapStripeStatus('cancelled')).toBe('CANCELED');
      expect(mapStripeStatus('unpaid')).toBe('UNPAID');
      expect(mapStripeStatus('unknown')).toBe('INACTIVE');
    });
  });
});
