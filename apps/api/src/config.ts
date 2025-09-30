import { z } from 'zod';

const rawConfig = {
  NODE_ENV: process.env.NODE_ENV,
  APP_URL: process.env.APP_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  MAGIC_LINK_RATE_LIMIT_MAX: process.env.MAGIC_LINK_RATE_LIMIT_MAX,
  MAGIC_LINK_RATE_LIMIT_WINDOW_MINUTES:
    process.env.MAGIC_LINK_RATE_LIMIT_WINDOW_MINUTES,
  MAGIC_LINK_TOKEN_TTL_MINUTES: process.env.MAGIC_LINK_TOKEN_TTL_MINUTES,
  SUBMISSION_RATE_LIMIT_MAX: process.env.SUBMISSION_RATE_LIMIT_MAX,
  SUBMISSION_RATE_LIMIT_WINDOW_MINUTES:
    process.env.SUBMISSION_RATE_LIMIT_WINDOW_MINUTES,
  SUBMISSION_ADMIN_RECIPIENTS: process.env.SUBMISSION_ADMIN_RECIPIENTS,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_DEFAULT_CURRENCY: process.env.STRIPE_DEFAULT_CURRENCY,
};

const configSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production', 'staging'])
      .default('development'),
    APP_URL: z
      .url({ message: 'APP_URL must be a valid URL' })
      .default('https://app.local.skydrop.zone:47281'),
    RESEND_API_KEY: z.string().trim().min(1).optional(),
    EMAIL_FROM: z
      .string()
      .trim()
      .pipe(z.email())
      .optional(),
    MAGIC_LINK_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(5),
    MAGIC_LINK_RATE_LIMIT_WINDOW_MINUTES: z
      .coerce
      .number()
      .int()
      .positive()
      .default(15),
    MAGIC_LINK_TOKEN_TTL_MINUTES: z
      .coerce
      .number()
      .int()
      .positive()
      .default(15),
    SUBMISSION_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(3),
    SUBMISSION_RATE_LIMIT_WINDOW_MINUTES: z
      .coerce
      .number()
      .int()
      .positive()
      .default(60),
    SUBMISSION_ADMIN_RECIPIENTS: z.string().optional(),
    STRIPE_SECRET_KEY: z.string().min(1).optional(),
    STRIPE_DEFAULT_CURRENCY: z
      .string()
      .trim()
      .regex(/^[a-z]{3}$/i, {
        message: 'STRIPE_DEFAULT_CURRENCY must be a 3-letter currency code.',
      })
      .default('usd'),
  })
  .superRefine((value, ctx) => {
    if (value.RESEND_API_KEY && !value.EMAIL_FROM) {
      ctx.addIssue({
        code: 'custom',
        path: ['EMAIL_FROM'],
        message: 'EMAIL_FROM is required when RESEND_API_KEY is provided.',
      });
    }
  });

const parsed = configSchema.parse(rawConfig);

const normalizedAppUrl = parsed.APP_URL.replace(/\/+$/, '');

export const serverConfig = {
  env: parsed.NODE_ENV,
  appUrl: normalizedAppUrl,
  email: {
    resendApiKey: parsed.RESEND_API_KEY ?? null,
    from: parsed.EMAIL_FROM ?? null,
  },
  magicLink: {
    tokenExpirationMinutes: parsed.MAGIC_LINK_TOKEN_TTL_MINUTES,
    rateLimit: {
      maxRequests: parsed.MAGIC_LINK_RATE_LIMIT_MAX,
      windowMs: parsed.MAGIC_LINK_RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
    },
  },
  submissions: {
    rateLimit: {
      maxRequests: parsed.SUBMISSION_RATE_LIMIT_MAX,
      windowMs: parsed.SUBMISSION_RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
    },
    adminRecipients: (parsed.SUBMISSION_ADMIN_RECIPIENTS ?? '')
      .split(',')
      .map(recipient => recipient.trim())
      .filter(recipient => recipient.length > 0),
  },
  billing: {
    stripeSecretKey: parsed.STRIPE_SECRET_KEY ?? null,
    defaultCurrency: parsed.STRIPE_DEFAULT_CURRENCY.toLowerCase(),
  },
} as const;

export type ServerConfig = typeof serverConfig;
