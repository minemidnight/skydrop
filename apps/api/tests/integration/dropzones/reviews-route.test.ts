import { UserRole } from '@skydrop/db';
import { generateId } from '@skydrop/utils';
import { Hono } from 'hono';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { prisma, cleanupTestData } from '../../test-db';

import { auth, SESSION_COOKIE_NAME } from '~/lib/auth';
import type { AppContext } from '~/middleware/auth';
import reviewRoutes from '~/routes/reviews';


describe('POST /api/reviews moderation safeguards', () => {
  let app: Hono<AppContext>;

  beforeEach(async () => {
    await cleanupTestData();
    app = new Hono<AppContext>();
    app.route('/api/reviews', reviewRoutes);
  });

  afterEach(async () => {
    await cleanupTestData();
  });

  const createUserWithSession = async () => {
    const uniqueSuffix = generateId(12);
    const user = await prisma.user.create({
      data: {
        id: generateId(15),
        email: `review-user-${uniqueSuffix}@example.com`,
        role: UserRole.USER,
      },
    });

    const session = await auth.createSession(user.id, 1);

    return { user, sessionId: session.id };
  };

  const createDropzone = async () =>
    prisma.dropzone.create({
      data: {
        name: `Moderation DZ ${Date.now()}`,
        country: 'US',
        latitude: 40.0,
        longitude: -73.0,
      },
    });

  const submitReview = async (
    sessionId: string,
    body: Record<string, unknown>
  ) => {
    return app.request('/api/reviews', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        cookie: `${SESSION_COOKIE_NAME}=${sessionId}`,
      },
      body: JSON.stringify(body),
    });
  };

  it('rejects a duplicate review from the same user with a clear message', async () => {
    const dropzone = await createDropzone();
    const { user, sessionId } = await createUserWithSession();

    const payload = {
      dropzoneId: dropzone.id,
      rating: 5,
      title: 'First impression',
      content: 'Great staff and wonderful atmosphere.',
    };

    const initialResponse = await submitReview(sessionId, payload);
    expect(initialResponse.status).toBe(201);

    const duplicateResponse = await submitReview(sessionId, payload);
    expect(duplicateResponse.status).toBe(409);

    const duplicateBody = (await duplicateResponse.json()) as {
      error?: string;
    };

    expect(duplicateBody.error).toBe(
      'You have already submitted a review for this dropzone.'
    );

    // ensure the duplicate attempt did not create a second review
    const reviews = await prisma.review.findMany({
      where: { dropzoneId: dropzone.id, userId: user.id },
    });
    expect(reviews).toHaveLength(1);
  });

  it('blocks abusive language with field-level guidance', async () => {
    const dropzone = await createDropzone();
    const { sessionId } = await createUserWithSession();

    const response = await submitReview(sessionId, {
      dropzoneId: dropzone.id,
      rating: 2,
      title: 'Spam alert',
      content: 'This place is a total scam with spam everywhere!!!',
    });

    expect(response.status).toBe(422);
    const body = (await response.json()) as {
      error?: string;
      fieldErrors?: Record<string, string[]>;
    };

    expect(body.error).toBe(
      'Your review contains language that violates our community guidelines.'
    );
    expect(body.fieldErrors?.content?.[0]).toContain('abusive');
  });

  it('rejects reviews containing links to deter spam submissions', async () => {
    const dropzone = await createDropzone();
    const { sessionId } = await createUserWithSession();

    const response = await submitReview(sessionId, {
      dropzoneId: dropzone.id,
      rating: 3,
      title: 'Visit my blog',
      content: 'Check out http://spam.example.com for more details.',
    });

    expect(response.status).toBe(422);
    const body = (await response.json()) as {
      error?: string;
      fieldErrors?: Record<string, string[]>;
    };

    expect(body.error).toBe(
      'Your review contains language that violates our community guidelines.'
    );
    expect(
      body.fieldErrors?.content?.some(message =>
        message.includes('Links are not allowed')
      )
    ).toBe(true);
  });

  it('blocks reviews with excessive repeated characters that evade filters', async () => {
    const dropzone = await createDropzone();
    const { sessionId } = await createUserWithSession();

    const response = await submitReview(sessionId, {
      dropzoneId: dropzone.id,
      rating: 4,
      title: 'Soooooo fun',
      content: 'This place is soooooooooooooo good!',
    });

    expect(response.status).toBe(422);
    const body = (await response.json()) as {
      error?: string;
      fieldErrors?: Record<string, string[]>;
    };

    expect(body.error).toBe(
      'Your review contains language that violates our community guidelines.'
    );
    expect(body.fieldErrors?.content?.[0]).toContain('excessive');
  });

  it('prevents duplicate content across different users', async () => {
    const dropzone = await createDropzone();
    const firstUser = await createUserWithSession();
    const secondUser = await createUserWithSession();

    const sharedContent =
      'Friendly instructors and a breathtaking jump over the coast.';

    const firstResponse = await submitReview(firstUser.sessionId, {
      dropzoneId: dropzone.id,
      rating: 5,
      title: 'Amazing outing',
      content: sharedContent,
    });

    expect(firstResponse.status).toBe(201);

    const secondResponse = await submitReview(secondUser.sessionId, {
      dropzoneId: dropzone.id,
      rating: 4,
      title: 'Great outing',
      content: sharedContent,
    });

    expect(secondResponse.status).toBe(409);
    const duplicateBody = (await secondResponse.json()) as {
      error?: string;
      fieldErrors?: Record<string, string[]>;
    };

    expect(duplicateBody.error).toBe(
      'A similar review has already been submitted for this dropzone.'
    );
    expect(duplicateBody.fieldErrors?.content?.[0]).toContain('unique feedback');
  });

  it('trims saved content and prevents case-insensitive duplicates', async () => {
    const dropzone = await createDropzone();
    const firstUser = await createUserWithSession();
    const secondUser = await createUserWithSession();

    const firstResponse = await submitReview(firstUser.sessionId, {
      dropzoneId: dropzone.id,
      rating: 5,
      title: 'Wonderful day',
      content: '  Wonderful Experience!  ',
    });

    expect(firstResponse.status).toBe(201);

    const savedReview = await prisma.review.findFirst({
      where: { dropzoneId: dropzone.id, userId: firstUser.user.id },
    });

    expect(savedReview?.content).toBe('Wonderful Experience!');

    const secondResponse = await submitReview(secondUser.sessionId, {
      dropzoneId: dropzone.id,
      rating: 4,
      title: 'wonderful day again',
      content: 'wonderful experience!',
    });

    expect(secondResponse.status).toBe(409);
    const duplicateBody = (await secondResponse.json()) as {
      error?: string;
      fieldErrors?: Record<string, string[]>;
    };

    expect(duplicateBody.error).toBe(
      'A similar review has already been submitted for this dropzone.'
    );
  });
});
