import { z } from 'zod';

export const SecretTagSchema = z.object({
  key: z.string(),
  value: z.string(),
});

export const SecretValueSchema = z.object({
  id: z.string(),
  title: z.string(),
  value: z.string(),
  tags: z.array(SecretTagSchema).optional(),
  vault: z.string(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const SecretConfigSchema = z.object({
  vault: z.string().default('skydrop'),
  environment: z
    .enum(['development', 'staging', 'production'])
    .default('development'),
  tags: z.record(z.string(), z.string()).optional(),
  cache: z
    .object({
      enabled: z.boolean().default(true),
      ttl: z.number().default(300), // 5 minutes
    })
    .optional(),
});

export type SecretTag = z.infer<typeof SecretTagSchema>;
export type SecretValue = z.infer<typeof SecretValueSchema>;
export type SecretConfig = z.infer<typeof SecretConfigSchema>;

export interface SecretManagerOptions {
  config?: Partial<SecretConfig>;
  opPath?: string; // Path to 1Password CLI
  debug?: boolean;
}

export interface CachedSecret {
  value: SecretValue;
  expiresAt: number;
}

export interface SecretQuery {
  title?: string;
  tags?: Record<string, string>;
  vault?: string;
}
