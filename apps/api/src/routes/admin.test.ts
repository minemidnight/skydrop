import { prisma } from '@skydrop/db';
import { UserRole } from '@skydrop/types';
import { createMiddleware } from 'hono/factory';
import { testClient } from 'hono/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import adminRoutes from './admin';
import type { AppContext } from '../middleware/auth';
import { getMonthlyRevenue } from '../services/billing';

const mocks = vi.hoisted(() => {
  const userCount = vi.fn();
  const dropzoneCount = vi.fn();
  const submissionCount = vi.fn();
  const reviewCount = vi.fn();
  const submissionFindMany = vi.fn();
  const reviewFindMany = vi.fn();

  return {
    userCount,
    dropzoneCount,
    submissionCount,
    reviewCount,
    submissionFindMany,
    reviewFindMany,
  };
});

vi.mock('@skydrop/db', () => ({
  Prisma: {},
  prisma: {
    $transaction: vi.fn(
      async (operations: Array<Promise<unknown>>) => Promise.all(operations)
    ),
    user: {
      count: mocks.userCount,
    },
    dropzone: {
      count: mocks.dropzoneCount,
    },
    dropzoneSubmission: {
      count: mocks.submissionCount,
      findMany: mocks.submissionFindMany,
    },
    review: {
      count: mocks.reviewCount,
      findMany: mocks.reviewFindMany,
    },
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
    mocks.userCount.mockReset();
    mocks.dropzoneCount.mockReset();
    mocks.submissionCount.mockReset();
    mocks.reviewCount.mockReset();
    mocks.submissionFindMany.mockReset();
    mocks.reviewFindMany.mockReset();
  });

  it('returns moderation counts and monthly revenue details', async () => {
    mocks.userCount.mockResolvedValue(42);
    mocks.dropzoneCount.mockResolvedValue(11);
    mocks.submissionCount.mockResolvedValue(3);
    mocks.reviewCount.mockResolvedValue(5);
    mocks.submissionFindMany.mockResolvedValue([{ id: 'sub1' }]);
    mocks.reviewFindMany.mockResolvedValue([{ id: 'review1' }]);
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
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(mockedGetMonthlyRevenue).toHaveBeenCalledTimes(1);
  });

  it('handles billing failures gracefully', async () => {
    mocks.userCount.mockResolvedValue(10);
    mocks.dropzoneCount.mockResolvedValue(4);
    mocks.submissionCount.mockResolvedValue(1);
    mocks.reviewCount.mockResolvedValue(2);
    mocks.submissionFindMany.mockResolvedValue([]);
    mocks.reviewFindMany.mockResolvedValue([]);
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
