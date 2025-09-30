import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import type { MagicLinkEmailPayload } from '../../../src/lib/email';
import type { AuthRoutes } from '../../../src/routes/auth';
import { prisma, cleanupTestData } from '../../test-db';

interface AuthTestAppOptions {
  rateLimitMax?: number;
  rateLimitWindowMinutes?: number;
}

const createAuthTestApp = async (options: AuthTestAppOptions = {}) => {
  vi.resetModules();

  const sendMagicLinkEmailMock = vi.fn<
    (payload: MagicLinkEmailPayload) => Promise<void>
  >(async () => {});

  vi.doMock('../../../src/lib/email', () => ({
    sendMagicLinkEmail: sendMagicLinkEmailMock,
  }));

  process.env.APP_URL = 'https://app.test.skydrop.zone';
  process.env.MAGIC_LINK_RATE_LIMIT_MAX = String(options.rateLimitMax ?? 2);
  process.env.MAGIC_LINK_RATE_LIMIT_WINDOW_MINUTES = String(
    options.rateLimitWindowMinutes ?? 60
  );
  delete process.env.RESEND_API_KEY;
  delete process.env.EMAIL_FROM;

  const { AuthRoutes } = await import('../../../src/routes/auth');
  const app = new AuthRoutes().getApp();

  return { app, sendMagicLinkEmailMock };
};

type AuthApp = ReturnType<AuthRoutes['getApp']>;

const requestMagicLink = async (app: AuthApp, email: string) => {
  return app.request('/magic-link', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({ email }),
  });
};

describe('Magic link delivery', () => {
  beforeEach(async () => {
    await cleanupTestData();
  });

  afterEach(async () => {
    await cleanupTestData();
    delete process.env.MAGIC_LINK_RATE_LIMIT_MAX;
    delete process.env.MAGIC_LINK_RATE_LIMIT_WINDOW_MINUTES;
    delete process.env.APP_URL;
  });

  it('creates single-use tokens and invalidates previous requests', async () => {
    const { app, sendMagicLinkEmailMock } = await createAuthTestApp({
      rateLimitMax: 5,
    });

    const email = `magic-link-test-${Date.now()}@example.com`;

    const firstResponse = await requestMagicLink(app, email);
    expect(firstResponse.status).toBe(200);
    expect(sendMagicLinkEmailMock).toHaveBeenCalledTimes(1);

    const firstTokens = await prisma.magicLinkToken.findMany({
      where: { user: { email } },
      orderBy: { createdAt: 'asc' },
    });

    expect(firstTokens).toHaveLength(1);
    expect(firstTokens[0]?.usedAt).toBeNull();

    const secondResponse = await requestMagicLink(app, email);
    expect(secondResponse.status).toBe(200);
    expect(sendMagicLinkEmailMock).toHaveBeenCalledTimes(2);

    const tokens = await prisma.magicLinkToken.findMany({
      where: { user: { email } },
      orderBy: { createdAt: 'asc' },
    });

    expect(tokens).toHaveLength(2);
    expect(tokens[0]?.usedAt).toBeInstanceOf(Date);
    expect(tokens[1]?.usedAt).toBeNull();
  });

  it('enforces rate limiting for repeated requests', async () => {
    const { app, sendMagicLinkEmailMock } = await createAuthTestApp({
      rateLimitMax: 2,
      rateLimitWindowMinutes: 120,
    });

    const email = `rate-limit-test-${Date.now()}@example.com`;

    const first = await requestMagicLink(app, email);
    expect(first.status).toBe(200);

    const second = await requestMagicLink(app, email);
    expect(second.status).toBe(200);

    const third = await requestMagicLink(app, email);
    expect(third.status).toBe(429);

    expect(sendMagicLinkEmailMock).toHaveBeenCalledTimes(2);
  });

  it('prevents reuse of verified magic link tokens', async () => {
    const { app, sendMagicLinkEmailMock } = await createAuthTestApp({
      rateLimitMax: 5,
    });

    const email = `verify-token-test-${Date.now()}@example.com`;

    const createResponse = await requestMagicLink(app, email);
    expect(createResponse.status).toBe(200);

    const magicLinkPayload = sendMagicLinkEmailMock.mock.calls[0]?.[0];
    expect(magicLinkPayload?.token).toBeDefined();

    const verifyUrl = `/verify-email?token=${magicLinkPayload!.token}&email=${encodeURIComponent(
      email
    )}`;

    const verifyResponse = await app.request(verifyUrl);
    expect(verifyResponse.status).toBe(302);

    const reusedResponse = await app.request(verifyUrl);
    expect(reusedResponse.status).toBe(400);

    const tokens = await prisma.magicLinkToken.findMany({
      where: { user: { email } },
    });

    expect(tokens.every(token => token.usedAt !== null)).toBe(true);
  });
});
