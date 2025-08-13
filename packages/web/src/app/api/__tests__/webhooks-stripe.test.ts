import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '../webhooks/stripe/route';

// Use hoisted mocks to avoid referencing top-level variables inside vi.mock factories
const { mockStripe, mockSubscriptionService } = vi.hoisted(() => {
  const mockStripe = {
    webhooks: {
      constructEvent: vi.fn(),
    },
  };
  const mockSubscriptionService = {
    handleWebhookEvent: vi.fn(),
  };
  return { mockStripe, mockSubscriptionService };
});

vi.mock('@/lib/stripe', () => ({
  stripe: mockStripe,
}));

vi.mock('@/lib/subscription', () => ({
  SubscriptionService: mockSubscriptionService,
}));

describe('/api/webhooks/stripe', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret';
  });

  describe('POST', () => {
    it('should handle valid webhook successfully', async () => {
      const mockEvent = {
        id: 'evt_123',
        type: 'customer.subscription.created',
        data: {
          object: {
            id: 'sub_123',
            status: 'active',
            metadata: { userId: 'user_123' },
          },
        },
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent);
      mockSubscriptionService.handleWebhookEvent.mockResolvedValue(undefined);

      const request = new NextRequest(
        'http://localhost:47200/api/webhooks/stripe',
        {
          method: 'POST',
          body: 'webhook_body',
          headers: {
            'stripe-signature': 'valid_signature',
          },
        }
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({ received: true });

      expect(mockStripe.webhooks.constructEvent).toHaveBeenCalledWith(
        'webhook_body',
        'valid_signature',
        'whsec_test_secret'
      );
      expect(mockSubscriptionService.handleWebhookEvent).toHaveBeenCalledWith(
        mockEvent
      );
    });

    it('should return 400 for invalid signature', async () => {
      mockStripe.webhooks.constructEvent.mockImplementation(() => {
        throw new Error('Invalid signature');
      });

      const request = new NextRequest(
        'http://localhost:47200/api/webhooks/stripe',
        {
          method: 'POST',
          body: 'webhook_body',
          headers: {
            'stripe-signature': 'invalid_signature',
          },
        }
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data).toEqual({ error: 'Invalid signature' });
    });

    it('should return 500 when webhook handler fails', async () => {
      const mockEvent = {
        id: 'evt_123',
        type: 'customer.subscription.created',
        data: { object: {} },
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent);
      mockSubscriptionService.handleWebhookEvent.mockRejectedValue(
        new Error('Database error')
      );

      const request = new NextRequest(
        'http://localhost:47200/api/webhooks/stripe',
        {
          method: 'POST',
          body: 'webhook_body',
          headers: {
            'stripe-signature': 'valid_signature',
          },
        }
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data).toEqual({ error: 'Webhook handler failed' });
    });

    it('should handle missing stripe-signature header', async () => {
      const request = new NextRequest(
        'http://localhost:47200/api/webhooks/stripe',
        {
          method: 'POST',
          body: 'webhook_body',
          headers: {},
        }
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data).toEqual({ error: 'Invalid signature' });
    });

    it('should handle subscription.updated event', async () => {
      const mockEvent = {
        id: 'evt_123',
        type: 'customer.subscription.updated',
        data: {
          object: {
            id: 'sub_123',
            status: 'past_due',
            metadata: { userId: 'user_123' },
          },
        },
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent);
      mockSubscriptionService.handleWebhookEvent.mockResolvedValue(undefined);

      const request = new NextRequest(
        'http://localhost:47200/api/webhooks/stripe',
        {
          method: 'POST',
          body: 'webhook_body',
          headers: {
            'stripe-signature': 'valid_signature',
          },
        }
      );

      const response = await POST(request);
      expect(response.status).toBe(200);
      expect(mockSubscriptionService.handleWebhookEvent).toHaveBeenCalledWith(
        mockEvent
      );
    });

    it('should handle subscription.deleted event', async () => {
      const mockEvent = {
        id: 'evt_123',
        type: 'customer.subscription.deleted',
        data: {
          object: {
            id: 'sub_123',
            metadata: { userId: 'user_123' },
          },
        },
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent);
      mockSubscriptionService.handleWebhookEvent.mockResolvedValue(undefined);

      const request = new NextRequest(
        'http://localhost:47200/api/webhooks/stripe',
        {
          method: 'POST',
          body: 'webhook_body',
          headers: {
            'stripe-signature': 'valid_signature',
          },
        }
      );

      const response = await POST(request);
      expect(response.status).toBe(200);
      expect(mockSubscriptionService.handleWebhookEvent).toHaveBeenCalledWith(
        mockEvent
      );
    });

    it('should handle invoice.payment_succeeded event', async () => {
      const mockEvent = {
        id: 'evt_123',
        type: 'invoice.payment_succeeded',
        data: {
          object: {
            id: 'in_123',
            subscription: 'sub_123',
            amount_paid: 999,
            currency: 'usd',
          },
        },
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent);
      mockSubscriptionService.handleWebhookEvent.mockResolvedValue(undefined);

      const request = new NextRequest(
        'http://localhost:47200/api/webhooks/stripe',
        {
          method: 'POST',
          body: 'webhook_body',
          headers: {
            'stripe-signature': 'valid_signature',
          },
        }
      );

      const response = await POST(request);
      expect(response.status).toBe(200);
      expect(mockSubscriptionService.handleWebhookEvent).toHaveBeenCalledWith(
        mockEvent
      );
    });

    it('should handle invoice.payment_failed event', async () => {
      const mockEvent = {
        id: 'evt_123',
        type: 'invoice.payment_failed',
        data: {
          object: {
            id: 'in_123',
            subscription: 'sub_123',
            amount_due: 999,
            currency: 'usd',
          },
        },
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent);
      mockSubscriptionService.handleWebhookEvent.mockResolvedValue(undefined);

      const request = new NextRequest(
        'http://localhost:47200/api/webhooks/stripe',
        {
          method: 'POST',
          body: 'webhook_body',
          headers: {
            'stripe-signature': 'valid_signature',
          },
        }
      );

      const response = await POST(request);
      expect(response.status).toBe(200);
      expect(mockSubscriptionService.handleWebhookEvent).toHaveBeenCalledWith(
        mockEvent
      );
    });

    it('should handle unknown event types gracefully', async () => {
      const mockEvent = {
        id: 'evt_123',
        type: 'unknown.event.type',
        data: { object: {} },
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent);
      mockSubscriptionService.handleWebhookEvent.mockResolvedValue(undefined);

      const request = new NextRequest(
        'http://localhost:47200/api/webhooks/stripe',
        {
          method: 'POST',
          body: 'webhook_body',
          headers: {
            'stripe-signature': 'valid_signature',
          },
        }
      );

      const response = await POST(request);
      expect(response.status).toBe(200);
      expect(mockSubscriptionService.handleWebhookEvent).toHaveBeenCalledWith(
        mockEvent
      );
    });

    it('should handle empty request body', async () => {
      mockStripe.webhooks.constructEvent.mockImplementation(() => {
        throw new Error('Empty body');
      });

      const request = new NextRequest(
        'http://localhost:47200/api/webhooks/stripe',
        {
          method: 'POST',
          body: '',
          headers: {
            'stripe-signature': 'valid_signature',
          },
        }
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data).toEqual({ error: 'Invalid signature' });
    });
  });
});
