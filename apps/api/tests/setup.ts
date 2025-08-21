import { execSync } from 'child_process';
import { resolve } from 'path';

import { config } from 'dotenv';

// Load environment variables from the root .env file
config({ path: resolve(__dirname, '../../../.env') });

// Ensure the test database is migrated before any tests run.
// This command is blocking and will complete before Vitest proceeds.
try {
  console.log('Running database migrations for API tests...');
  execSync('pnpm --filter @skydrop/db db:migrate', { stdio: 'inherit' });
  console.log('Database migrations completed.');
} catch (error) {
  console.error('Failed to run database migrations:', error);
  process.exit(1);
}
