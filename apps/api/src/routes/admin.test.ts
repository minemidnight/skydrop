import { prisma } from '@skydrop/db';
import { UserRole } from '@skydrop/types';
import { createMiddleware } from 'hono/factory';
import { testClient } from 'hono/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import adminRoutes from './admin';
import type { AppContext } from '../middleware/auth';
import { getMonthlyRevenue } from '../services/billing';

vi.mock('@skydrop/db', () => ({
  Prisma: {},
  prisma: {
    $transaction: vi.fn(),
  },
}));

vi.mock('../middleware/auth', () => ({
  authMiddleware: createMiddleware<AppContext>(async (c, next) => {
    c.set('user', {
      id: 'admin-user',
      email: 'admin@example.com',
      role: UserRole.ADMIN,
      name: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await next();
  }),
}));

vi.mock('../services/billing', () => ({
  getMonthlyRevenue: vi.fn(),
}));

type MockedTransaction = ReturnType<typeof vi.fn>;

const mockedTransaction = prisma
  .$transaction as unknown as MockedTransaction;
const mockedGetMonthlyRevenue = vi.mocked(getMonthlyRevenue);

type StatsRouteClient = {
  stats: {
    $get: (args?: { headers?: Record<string, string> }) => Promise<Response>;
  };
};

interface AdminStatsResponse {
  pendingSubmissions: number;
  pendingReviews: number;
  monthlyRevenue: {
    amountCents: number;
    currency: string;
    intervalStart: number;
    intervalEnd: number;
  } | null;
}

describe('Admin routes - stats', () => {
  const client = testClient(adminRoutes) as StatsRouteClient;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns moderation counts and monthly revenue details', async () => {
    mockedTransaction.mockResolvedValue([
      42,
      11,
      3,
      5,
      [{ id: 'sub1' }],
      [{ id: 'review1' }],
    ]);
    mockedGetMonthlyRevenue.mockResolvedValue({
      amountCents: 187500,
      currency: 'usd',
      intervalStart: 1,
      intervalEnd: 2,
    });

    const response = await client.stats.$get({
      headers: { cookie: 'session=mock-session' },
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as AdminStatsResponse;

    expect(body.pendingSubmissions).toBe(3);
    expect(body.pendingReviews).toBe(5);
    expect(body.monthlyRevenue).toEqual({
      amountCents: 187500,
      currency: 'usd',
      intervalStart: 1,
      intervalEnd: 2,
    });
    expect(mockedTransaction).toHaveBeenCalledTimes(1);
    expect(mockedGetMonthlyRevenue).toHaveBeenCalledTimes(1);
  });

  it('handles billing failures gracefully', async () => {
    mockedTransaction.mockResolvedValue([
      10,
      4,
      1,
      2,
      [],
      [],
    ]);
    mockedGetMonthlyRevenue.mockRejectedValue(new Error('billing error'));

    const response = await client.stats.$get({
      headers: { cookie: 'session=mock-session' },
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as AdminStatsResponse;

    expect(body.pendingSubmissions).toBe(1);
    expect(body.pendingReviews).toBe(2);
    expect(body.monthlyRevenue).toBeNull();
  });
});
