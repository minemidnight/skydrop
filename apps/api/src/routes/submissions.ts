import { zValidator } from '@hono/zod-validator';
import type { Prisma } from '@skydrop/db';
import { prisma } from '@skydrop/db';
import { logger } from '@skydrop/shared';
import {
  AuditAction,
  SubmissionStatus,
  dropzoneAircraftSchema,
  dropzoneFacilitiesSchema,
  dropzoneOpeningMonthsSchema,
  dropzonePhotoSchema,
} from '@skydrop/types';
import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import { z } from 'zod';

import { serverConfig } from '../config';
import { auth, SESSION_COOKIE_NAME } from '../lib/auth';
import {
  sendSubmissionAdminAlertEmail,
  sendSubmissionReceiptEmail,
} from '../lib/email';
import { recordSubmissionStatusTransition } from '../services/submission-events';

const submissionRoutes = new Hono();

const preprocessOptionalString = (
  schema: z.ZodString,
  options?: { min?: number; max?: number }
) => {
  let configuredSchema = schema;

  if (options?.min) {
    configuredSchema = configuredSchema.min(
      options.min,
      `Must be at least ${options.min} characters long.`
    );
  }

  if (options?.max) {
    configuredSchema = configuredSchema.max(
      options.max,
      `Must be at most ${options.max} characters long.`
    );
  }

  return z.preprocess(value => {
    if (value === null || value === undefined) {
      return undefined;
    }
    if (typeof value !== 'string') {
      return value;
    }
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
  }, configuredSchema.optional());
};

const optionalUrlSchema = (message: string) =>
  z.preprocess(
    value => {
      if (value === null || value === undefined) {
        return undefined;
      }
      if (typeof value !== 'string') {
        return value;
      }
      const trimmed = value.trim();
      return trimmed === '' ? undefined : trimmed;
    },
    z.string().trim().pipe(z.url({ message })).optional()
  );

const optionalEmailSchema = (message: string) =>
  z.preprocess(
    value => {
      if (value === null || value === undefined) {
        return undefined;
      }
      if (typeof value !== 'string') {
        return value;
      }
      const trimmed = value.trim();
      return trimmed === '' ? undefined : trimmed.toLowerCase();
    },
    z.string().trim().pipe(z.email({ message })).optional()
  );

const optionalCoordinateSchema = (type: 'latitude' | 'longitude') =>
  z.preprocess(
    value => {
      if (value === null || value === undefined) {
        return undefined;
      }
      if (typeof value === 'string') {
        const trimmed = value.trim();
        if (trimmed === '') {
          return undefined;
        }
        const numeric = Number(trimmed);
        return Number.isNaN(numeric) ? undefined : numeric;
      }
      return value;
    },
    (type === 'latitude'
      ? z
          .number()
          .min(-90, 'Latitude must be between -90 and 90 degrees.')
          .max(90, 'Latitude must be between -90 and 90 degrees.')
      : z
          .number()
          .min(-180, 'Longitude must be between -180 and 180 degrees.')
          .max(180, 'Longitude must be between -180 and 180 degrees.')
    ).optional()
  );

const optionalIntegerSchema = (
  message: string,
  options: { min?: number; max?: number } = {}
) =>
  z.preprocess(
    value => {
      if (value === null || value === undefined) {
        return undefined;
      }
      if (typeof value === 'string') {
        const trimmed = value.trim();
        if (trimmed === '') {
          return undefined;
        }
        const numeric = Number(trimmed);
        return Number.isNaN(numeric) ? undefined : numeric;
      }
      return value;
    },
    z
      .number()
      .int(message)
      .min(options.min ?? 0, message)
      .max(options.max ?? Number.MAX_SAFE_INTEGER, message)
      .optional()
  );

const optionalBooleanSchema = () =>
  z.preprocess(
    value => {
      if (typeof value === 'string') {
        const trimmed = value.trim().toLowerCase();
        if (trimmed === '') {
          return undefined;
        }
        if (trimmed === 'true') {
          return true;
        }
        if (trimmed === 'false') {
          return false;
        }
      }
      return value;
    },
    z.boolean().optional()
  );

const submissionPayloadSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, 'Name must be at least 3 characters long.')
      .max(150, 'Name must be at most 150 characters long.'),
    country: z
      .string()
      .trim()
      .min(2, 'Country is required.')
      .max(100, 'Country name must be at most 100 characters.'),
    region: preprocessOptionalString(z.string(), { min: 2, max: 120 }),
    city: preprocessOptionalString(z.string(), { min: 2, max: 120 }),
    latitude: optionalCoordinateSchema('latitude'),
    longitude: optionalCoordinateSchema('longitude'),
    website: optionalUrlSchema('Must be a valid URL.'),
    email: optionalEmailSchema('Contact email must be valid.'),
    phone: z
      .preprocess(
        value => {
          if (value === null || value === undefined) {
            return undefined;
          }
          if (typeof value !== 'string') {
            return value;
          }
          const trimmed = value.trim();
          return trimmed === '' ? undefined : trimmed;
        },
        z
          .string()
          .regex(
            /^[\d+().\-\s]{7,}$/,
            'Phone numbers must contain at least 7 digits and may include spaces or punctuation.'
          )
          .optional()
      ),
    description: preprocessOptionalString(z.string(), { max: 5000 }),
    currency: z.preprocess(
      value => {
        if (value === null || value === undefined) {
          return undefined;
        }
        if (typeof value !== 'string') {
          return value;
        }
        const trimmed = value.trim();
        return trimmed === '' ? undefined : trimmed.toUpperCase();
      },
      z
        .string()
        .length(3, 'Currency must be a 3-letter ISO code.')
        .optional()
    ),
    priceTandem: optionalIntegerSchema('Tandem price must be a whole number.'),
    priceAff: optionalIntegerSchema('AFF price must be a whole number.'),
    altitudeMeters: optionalIntegerSchema(
      'Altitude must be a whole number.',
      { min: 0, max: 15000 }
    ),
    aircraft: z
      .array(dropzoneAircraftSchema)
      .max(10, 'Up to 10 aircraft entries may be provided.')
      .optional(),
    facilities: dropzoneFacilitiesSchema.optional(),
    isYearRound: optionalBooleanSchema(),
    indoorTunnel: optionalBooleanSchema(),
    hasAff: optionalBooleanSchema(),
    hasAccommodation: optionalBooleanSchema(),
    hasRestaurant: optionalBooleanSchema(),
    hasEquipmentRental: optionalBooleanSchema(),
    openingMonths: dropzoneOpeningMonthsSchema.optional(),
    logoUrl: optionalUrlSchema('Logo URL must be a valid URL.'),
    photos: z
      .array(dropzonePhotoSchema)
      .max(10, 'Up to 10 photos may be provided.')
      .optional(),
  })
  .strict()
  .superRefine((payload, ctx) => {
    if (
      (payload.latitude !== undefined && payload.longitude === undefined) ||
      (payload.longitude !== undefined && payload.latitude === undefined)
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'Latitude and longitude must both be provided together.',
        path: payload.latitude === undefined ? ['latitude'] : ['longitude'],
      });
    }
  });

const dropzoneIdSchema = z.preprocess(
  value => {
    if (value === null || value === undefined) {
      return undefined;
    }
    if (typeof value !== 'string') {
      return value;
    }
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
  },
  z.string().min(1, 'Dropzone identifier cannot be empty.').optional()
);

const structuredSubmissionSchema = z.object({
  dropzoneId: dropzoneIdSchema,
  payload: submissionPayloadSchema,
  submitter: z.object({
    email: z
      .string()
      .trim()
      .pipe(z.email({ message: 'A valid email is required.' }))
      .transform(value => value.toLowerCase()),
    name: preprocessOptionalString(z.string(), { min: 2, max: 120 }),
    message: preprocessOptionalString(z.string(), { max: 2000 }),
  }),
});

const submissionSchema = z.preprocess(raw => {
  if (
    raw &&
    typeof raw === 'object' &&
    !Array.isArray(raw) &&
    !('payload' in (raw as Record<string, unknown>)) &&
    'submitterEmail' in (raw as Record<string, unknown>)
  ) {
    const legacy = raw as Record<string, unknown>;
    return {
      dropzoneId: legacy.dropzoneId,
      payload: {
        name: legacy.name,
        country: legacy.country,
        city: legacy.city,
        description: legacy.description,
        website: legacy.website,
      },
      submitter: {
        email: legacy.submitterEmail,
      },
    };
  }

  return raw;
}, structuredSubmissionSchema);

type SubmissionRequest = z.infer<typeof structuredSubmissionSchema>;

const toJsonValue = <T>(value: T): Prisma.InputJsonValue =>
  JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;

const extractClientIp = (req: Request): string | undefined => {
  const forwardedHeaders =
    req.headers.get('cf-connecting-ip') ??
    req.headers.get('x-forwarded-for') ??
    req.headers.get('x-real-ip');

  if (!forwardedHeaders) {
    return undefined;
  }

  const [first] = forwardedHeaders.split(',');
  const trimmed = first?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
};

submissionRoutes.post('/', zValidator('json', submissionSchema), async c => {
  const submissionData = c.req.valid('json') as SubmissionRequest;

  const clientIp = extractClientIp(c.req.raw);
  const userAgent = c.req.header('User-Agent') ?? null;
  const sessionId = getCookie(c, SESSION_COOKIE_NAME);

  let submitterUserId: string | null = null;
  if (sessionId) {
    try {
      const { user } = await auth.validateSession(sessionId);
      submitterUserId = user?.id ?? null;
    } catch (error) {
      logger.warn(
        { error, sessionId },
        'Failed to validate session while processing submission.'
      );
    }
  }

  const rateLimitWindowStart = new Date(
    Date.now() - serverConfig.submissions.rateLimit.windowMs
  );

  const rateLimitConditions: Prisma.DropzoneSubmissionWhereInput[] = [];
  if (submissionData.submitter.email) {
    rateLimitConditions.push({
      submitterEmail: submissionData.submitter.email,
    });
  }
  if (clientIp) {
    rateLimitConditions.push({ submitterIp: clientIp });
  }
  if (submitterUserId) {
    rateLimitConditions.push({ submitterUserId });
  }

  if (rateLimitConditions.length > 0) {
    const submissionCount = await prisma.dropzoneSubmission.count({
      where: {
        createdAt: { gte: rateLimitWindowStart },
        OR: rateLimitConditions,
      },
    });

    if (submissionCount >= serverConfig.submissions.rateLimit.maxRequests) {
      return c.json(
        {
          error:
            'Submission rate limit exceeded. Please try again after some time.',
        },
        429
      );
    }
  }

  try {
    const submission = await prisma.$transaction(async tx => {
      const created = await tx.dropzoneSubmission.create({
        data: {
          dropzoneId: submissionData.dropzoneId ?? null,
          payload: toJsonValue(submissionData.payload),
          submitterEmail: submissionData.submitter.email,
          submitterName: submissionData.submitter.name ?? null,
          message: submissionData.submitter.message ?? null,
          status: SubmissionStatus.PENDING,
          submitterUserId,
          submitterIp: clientIp ?? null,
          metadata: toJsonValue({
            userAgent,
            receivedAt: new Date().toISOString(),
            source: 'public-form',
          }),
        },
      });

      await recordSubmissionStatusTransition({
        tx,
        submissionId: created.id,
        previousStatus: null,
        nextStatus: SubmissionStatus.PENDING,
        actorId: submitterUserId,
        actorEmail: submissionData.submitter.email,
        metadata: {
          ip: clientIp,
          userAgent,
        },
        auditAction: AuditAction.SUBMISSION_CREATED,
        auditDetails: {
          dropzoneId: submissionData.dropzoneId ?? null,
        },
      });

      return created;
    });

    const notificationTasks: Promise<void>[] = [
      sendSubmissionReceiptEmail({
        submissionId: submission.id,
        dropzoneName: submissionData.payload.name,
        submitterEmail: submissionData.submitter.email,
        submitterName: submissionData.submitter.name ?? null,
        message: submissionData.submitter.message ?? null,
      }),
    ];

    if (serverConfig.submissions.adminRecipients.length > 0) {
      notificationTasks.push(
        sendSubmissionAdminAlertEmail({
          submissionId: submission.id,
          dropzoneName: submissionData.payload.name,
          submitterEmail: submissionData.submitter.email,
          submitterName: submissionData.submitter.name ?? null,
          message: submissionData.submitter.message ?? null,
          recipients: serverConfig.submissions.adminRecipients,
          country: submissionData.payload.country,
          region: submissionData.payload.region ?? null,
          city: submissionData.payload.city ?? null,
        })
      );
    }

    const notificationResults = await Promise.allSettled(notificationTasks);
    notificationResults.forEach(result => {
      if (result.status === 'rejected') {
        logger.error(
          { err: result.reason, submissionId: submission.id },
          'Submission notification dispatch failed.'
        );
      }
    });

    return c.json({ success: true, message: 'Submission received.' }, 201);
  } catch (error) {
    logger.error(
      {
        err: error,
        dropzoneId: submissionData.dropzoneId ?? null,
        submitterEmail: submissionData.submitter.email,
      },
      'Failed to create submission'
    );
    return c.json(
      { error: 'Failed to save submission to the database.' },
      500
    );
  }
});

export default submissionRoutes;
