import { zValidator } from '@hono/zod-validator';
import { SubmissionStatus } from '@prisma/client';
import { prisma } from '@skydrop/db';
import logger from '@skydrop/shared/logger';
import { Hono } from 'hono';
import { z } from 'zod';

const submissionRoutes = new Hono();

// Zod schema for validating incoming submission data.
const submissionSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters long.'),
  country: z.string().min(2, 'Country is required.'),
  city: z.string().optional(),
  description: z.string().optional(),
  website: z.string().url('Must be a valid URL.').optional().or(z.literal('')),
  submitterEmail: z.string().email('A valid email is required.'),
});

submissionRoutes.post('/', zValidator('json', submissionSchema), async c => {
  const submissionData = c.req.valid('json');

  try {
    await prisma.dropzoneSubmission.create({
      data: {
        payload: submissionData,
        submitterEmail: submissionData.submitterEmail,
        status: SubmissionStatus.PENDING,
      },
    });

    return c.json({ success: true, message: 'Submission received.' }, 201);
  } catch (error) {
    logger.error({ err: error }, 'Failed to create submission');
    return c.json({ error: 'Failed to save submission to the database.' }, 500);
  }
});

export default submissionRoutes;
