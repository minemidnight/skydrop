import { AuditAction, SubmissionStatus } from '@skydrop/types';
import { Hono } from 'hono';
import { beforeEach, afterEach, describe, expect, it, vi, type Mock } from 'vitest';


import { prisma, cleanupTestData } from '../../test-db';

const TEST_IP = '203.0.113.10';
const TEST_USER_AGENT = 'vitest-submission-test';

interface SubmissionTestApp {
  app: Hono;
  sendSubmissionReceiptEmailMock: Mock;
  sendSubmissionAdminAlertEmailMock: Mock;
}

const createSubmissionTestApp = async (
  options: { rateLimitMax?: number; adminRecipients?: string[] } = {}
): Promise<SubmissionTestApp> => {
  vi.resetModules();
  vi.clearAllMocks();

  process.env.APP_URL = 'https://app.test.skydrop.zone';
  process.env.SUBMISSION_RATE_LIMIT_MAX = String(options.rateLimitMax ?? 5);
  process.env.SUBMISSION_RATE_LIMIT_WINDOW_MINUTES = '60';
  process.env.SUBMISSION_ADMIN_RECIPIENTS = options.adminRecipients
    ? options.adminRecipients.join(',')
    : 'alerts@test.skydrop.zone';

  const sendSubmissionReceiptEmailMock = vi
    .fn<() => Promise<void>>()
    .mockResolvedValue(undefined);
  const sendSubmissionAdminAlertEmailMock = vi
    .fn<() => Promise<void>>()
    .mockResolvedValue(undefined);
  const sendSubmissionStatusEmailMock = vi
    .fn<() => Promise<void>>()
    .mockResolvedValue(undefined);

  vi.doMock('../../../src/lib/email', () => ({
    sendSubmissionReceiptEmail: sendSubmissionReceiptEmailMock,
    sendSubmissionAdminAlertEmail: sendSubmissionAdminAlertEmailMock,
    sendSubmissionStatusEmail: sendSubmissionStatusEmailMock,
  }));

  const submissionModule = await import('../../../src/routes/submissions');
  const submissionRoutes = submissionModule.default;

  const app = new Hono();
  app.route('/', submissionRoutes);

  return {
    app,
    sendSubmissionReceiptEmailMock,
    sendSubmissionAdminAlertEmailMock,
  };
};

describe('Submissions API', () => {
  beforeEach(async () => {
    await cleanupTestData();
  });

  afterEach(async () => {
    await cleanupTestData();
    delete process.env.SUBMISSION_RATE_LIMIT_MAX;
    delete process.env.SUBMISSION_RATE_LIMIT_WINDOW_MINUTES;
    delete process.env.SUBMISSION_ADMIN_RECIPIENTS;
    delete process.env.APP_URL;
    vi.resetModules();
    vi.clearAllMocks();
    vi.unmock('../../../src/lib/email');
  });

  const makeSubmissionRequest = async (
    app: Hono,
    body: unknown
  ) =>
    app.request('/', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': TEST_IP,
        'user-agent': TEST_USER_AGENT,
      },
      body: JSON.stringify(body),
    });

  it('creates a submission with metadata, events, and notifications', async () => {
    const { app, sendSubmissionReceiptEmailMock, sendSubmissionAdminAlertEmailMock } =
      await createSubmissionTestApp({ adminRecipients: ['alerts@test.skydrop.zone'] });

    const response = await makeSubmissionRequest(app, {
      payload: {
        name: 'Test Dropzone',
        country: 'United States',
        website: 'https://example.com',
        description: 'A test submission',
      },
      submitter: {
        email: 'submitter@example.com',
        name: 'Sky Diver',
        message: 'Please review our dropzone.',
      },
    });

    expect(response.status).toBe(201);

    const submission = await prisma.dropzoneSubmission.findFirst({
      where: { submitterEmail: 'submitter@example.com' },
    });

    expect(submission).not.toBeNull();
    expect(submission?.submitterName).toBe('Sky Diver');
    expect(submission?.message).toBe('Please review our dropzone.');
    expect(submission?.submitterIp).toBe(TEST_IP);
    expect(submission?.status).toBe(SubmissionStatus.PENDING);
    expect(submission?.metadata).toMatchObject({
      userAgent: TEST_USER_AGENT,
      source: 'public-form',
    });

    const events = await prisma.dropzoneSubmissionEvent.findMany({
      where: { submissionId: submission!.id },
    });
    expect(events).toHaveLength(1);
    expect(events[0]?.nextStatus).toBe(SubmissionStatus.PENDING);

    const auditLogs = await prisma.auditLog.findMany({
      where: { resourceId: submission!.id },
    });
    const actions = auditLogs.map(log => log.action);
    expect(actions).toContain(AuditAction.SUBMISSION_CREATED);
    expect(actions).toContain(AuditAction.SUBMISSION_STATUS_CHANGED);

    expect(sendSubmissionReceiptEmailMock).toHaveBeenCalledTimes(1);
    expect(sendSubmissionAdminAlertEmailMock).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid submissions', async () => {
    const { app } = await createSubmissionTestApp();

    const response = await makeSubmissionRequest(app, {
      payload: {
        country: 'United States',
      },
      submitter: {
        email: 'invalid@example.com',
      },
    });

    expect(response.status).toBe(400);
    const body = (await response.json()) as { error?: string };
    expect(body.error).toBeDefined();
  });

  it('enforces rate limiting by email and IP', async () => {
    const { app } = await createSubmissionTestApp({ rateLimitMax: 2 });

    const payload = {
      payload: {
        name: 'Rate Limited DZ',
        country: 'Canada',
      },
      submitter: {
        email: 'rate-limit@example.com',
      },
    };

    const first = await makeSubmissionRequest(app, payload);
    expect(first.status).toBe(201);

    const second = await makeSubmissionRequest(app, payload);
    expect(second.status).toBe(201);

    const third = await makeSubmissionRequest(app, payload);
    expect(third.status).toBe(429);
  });
});
