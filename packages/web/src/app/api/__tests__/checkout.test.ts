import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '../checkout/route';

// Mock dependencies
vi.mock('@/lib/auth', () => ({
  getUser: vi.fn(),
}));

vi.mock('@/lib/subscription', () => ({
  SubscriptionService: {
    createCheckoutSession: vi.fn(),
  },
}));

const mockGetUser = vi.mocked((await import('@/lib/auth')).getUser);
const mockSubscriptionService = vi.mocked(
  (await import('@/lib/subscription')).SubscriptionService
);

describe('/api/checkout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST', () => {
    it('should create checkout session successfully', async () => {
      const mockUser = {
        id: 'user_123',
        email: 'test@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
        role: 'USER' as const,
        lastLogin: null,
      };
      mockGetUser.mockResolvedValue(mockUser);
      mockSubscriptionService.createCheckoutSession.mockResolvedValue(
        'https://checkout.stripe.com/pay/cs_123'
      );

      const request = new NextRequest('http://localhost:47200/api/checkout', {
        method: 'POST',
        body: JSON.stringify({
          plan: 'PRO',
          successUrl: 'http://localhost:47200/success',
          cancelUrl: 'http://localhost:47200/cancel',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        url: 'https://checkout.stripe.com/pay/cs_123',
      });

      expect(
        mockSubscriptionService.createCheckoutSession
      ).toHaveBeenCalledWith(
        'user_123',
        'PRO',
        'http://localhost:47200/success',
        'http://localhost:47200/cancel'
      );
    });

    it('should return 401 when user not authenticated', async () => {
      mockGetUser.mockResolvedValue(null);

      const request = new NextRequest('http://localhost:47200/api/checkout', {
        method: 'POST',
        body: JSON.stringify({
          plan: 'PRO',
          successUrl: 'http://localhost:47200/success',
          cancelUrl: 'http://localhost:47200/cancel',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data).toEqual({ error: 'Unauthorized' });
    });

    it('should return 400 for invalid request data', async () => {
      const mockUser = {
        id: 'user_123',
        email: 'test@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
        role: 'USER' as const,
        lastLogin: null,
      };
      mockGetUser.mockResolvedValue(mockUser);

      const request = new NextRequest('http://localhost:47200/api/checkout', {
        method: 'POST',
        body: JSON.stringify({
          plan: 'INVALID_PLAN',
          successUrl: 'invalid-url',
          cancelUrl: 'http://localhost:47200/cancel',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid request data');
      expect(data.details).toBeDefined();
    });

    it('should return 500 when checkout session creation fails', async () => {
      const mockUser = {
        id: 'user_123',
        email: 'test@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
        role: 'USER' as const,
        lastLogin: null,
      };
      mockGetUser.mockResolvedValue(mockUser);
      mockSubscriptionService.createCheckoutSession.mockRejectedValue(
        new Error('Stripe API error')
      );

      const request = new NextRequest('http://localhost:47200/api/checkout', {
        method: 'POST',
        body: JSON.stringify({
          plan: 'PRO',
          successUrl: 'http://localhost:47200/success',
          cancelUrl: 'http://localhost:47200/cancel',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data).toEqual({ error: 'Failed to create checkout session' });
    });

    it('should handle malformed JSON', async () => {
      const mockUser = {
        id: 'user_123',
        email: 'test@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
        role: 'USER' as const,
        lastLogin: null,
      };
      mockGetUser.mockResolvedValue(mockUser);

      const request = new NextRequest('http://localhost:47200/api/checkout', {
        method: 'POST',
        body: 'invalid json',
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data).toEqual({ error: 'Failed to create checkout session' });
    });

    it('should validate all required fields', async () => {
      const mockUser = {
        id: 'user_123',
        email: 'test@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
        role: 'USER' as const,
        lastLogin: null,
      };
      mockGetUser.mockResolvedValue(mockUser);

      const request = new NextRequest('http://localhost:47200/api/checkout', {
        method: 'POST',
        body: JSON.stringify({
          plan: 'PRO',
          // Missing successUrl and cancelUrl
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid request data');
      expect(data.details).toHaveLength(2); // Two missing fields
    });

    it('should only accept valid plan types', async () => {
      const mockUser = {
        id: 'user_123',
        email: 'test@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
        role: 'USER' as const,
        lastLogin: null,
      };
      mockGetUser.mockResolvedValue(mockUser);

      const request = new NextRequest('http://localhost:47200/api/checkout', {
        method: 'POST',
        body: JSON.stringify({
          plan: 'ENTERPRISE', // Not a valid plan
          successUrl: 'http://localhost:47200/success',
          cancelUrl: 'http://localhost:47200/cancel',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid request data');
    });

    it('should validate URL format', async () => {
      const mockUser = {
        id: 'user_123',
        email: 'test@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
        role: 'USER' as const,
        lastLogin: null,
      };
      mockGetUser.mockResolvedValue(mockUser);

      const request = new NextRequest('http://localhost:47200/api/checkout', {
        method: 'POST',
        body: JSON.stringify({
          plan: 'PRO',
          successUrl: 'not-a-url',
          cancelUrl: 'also-not-a-url',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid request data');
    });
  });
});
