import { z } from 'zod';

// This schema defines all environment variables the web app uses.
// Vite exposes client-safe variables via `import.meta.env`.
const envSchema = z.object({
  // Public variables (must be prefixed with VITE_)
  VITE_API_URL: z
    .string()
    .url('VITE_API_URL must be a valid URL')
    .default('https://api.local.skydrop.zone:47281'),
  VITE_APP_URL: z
    .string()
    .url('VITE_APP_URL must be a valid URL')
    .default('https://app.local.skydrop.zone:47281'),

  // This is a special variable provided by Vite
  MODE: z.enum(['development', 'production', 'test']).default('development'),
});

// We use `safeParse` to avoid throwing an error during the initial module load.
const parsedResult = envSchema.safeParse(import.meta.env);

if (!parsedResult.success) {
  // eslint-disable-next-line no-console -- Build-time error logging is appropriate
  console.error(
    '❌ Invalid environment variables:',
    parsedResult.error.flatten().fieldErrors
  );
  // This will halt the build process if the environment is not correctly configured.
  throw new Error(
    'Invalid environment variables. Please check your .env file.'
  );
}

// Export the validated and typed environment variables for use throughout the app.
export const env = parsedResult.data;
