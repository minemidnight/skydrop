import { UserRole, type Prisma } from '@skydrop/db';
// Import SQLite-generated Prisma client directly for E2E tests
import { PrismaClient } from '../../../../../packages/db/src/generated/sqlite-client/index.js';

import {
  DROPZONE_FIXTURES,
  EXISTING_SUBMISSION_FIXTURE,
  REVIEWER_FIXTURE,
  REVIEW_FIXTURE,
  SEEDED_DROPZONE_COUNT,
  SEEDED_SUBMISSION_STATUS,
} from './fixtures';

interface SeedOptions {
  dropzoneCount?: number;
}

export async function seedTestData(databaseUrl: string, options: SeedOptions = {}) {
  // Use SQLite client with the SQLite database URL
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: databaseUrl
      }
    }
  });
  const { dropzoneCount = SEEDED_DROPZONE_COUNT } = options;

  if (dropzoneCount > DROPZONE_FIXTURES.length) {
    throw new Error(
      `Requested ${dropzoneCount} dropzones but only ${DROPZONE_FIXTURES.length} fixtures are defined.`,
    );
  }

  try {
    const reviewer = await prisma.user.create({
      data: {
        email: REVIEWER_FIXTURE.email,
        name: REVIEWER_FIXTURE.name,
        role: UserRole.USER,
      },
    });

    const dropzones = await Promise.all(
      DROPZONE_FIXTURES.slice(0, dropzoneCount).map(dropzone =>
        prisma.dropzone.create({
          data: dropzone,
        }),
      ),
    );

    await prisma.review.create({
      data: {
        dropzoneId: dropzones[0]!.id,
        userId: reviewer.id,
        rating: REVIEW_FIXTURE.rating,
        title: REVIEW_FIXTURE.title,
        content: REVIEW_FIXTURE.content,
        isApproved: REVIEW_FIXTURE.isApproved,
        createdAt: REVIEW_FIXTURE.createdAt,
      },
    });

    await prisma.dropzoneSubmission.create({
      data: {
        payload: EXISTING_SUBMISSION_FIXTURE as unknown as Prisma.JsonObject,
        status: SEEDED_SUBMISSION_STATUS,
        submitterEmail: EXISTING_SUBMISSION_FIXTURE.submitterEmail,
      },
    });
  } finally {
    await prisma.$disconnect();
  }
}
