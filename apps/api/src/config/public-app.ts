import { z } from 'zod';

const rawPublicAppConfig = {
  url: process.env.APP_URL,
};

const publicAppConfigSchema = z.object({
  url: z
    .string()
    .trim()
    .url({ message: 'APP_URL must be a valid URL' })
    .default('https://app.local.skydrop.zone:47281'),
});

const parsed = publicAppConfigSchema.parse(rawPublicAppConfig);

const normalizedUrl = parsed.url.replace(/\/+$/, '');

export const publicAppConfig = {
  url: normalizedUrl,
} as const;

export type PublicAppConfig = typeof publicAppConfig;
