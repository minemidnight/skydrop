import { execSync } from 'child_process';
import { join } from 'path';

// This function is executed once before all tests suites.
export default async function setup() {
  console.log('\nSetting up ephemeral test database...');

  // Define a unique, file-based SQLite database for this test run.
  const dbUrl = `file:${join(__dirname, './test.db')}`;
  process.env.DATABASE_URL = dbUrl;

  // Find the monorepo root to correctly execute the pnpm command.
  const projectRoot = join(__dirname, '../../..');

  // Execute the 'prisma db push' command against the test database.
  // This is a non-interactive command that syncs the schema.
  execSync(`pnpm --filter @skydrop/db db:push`, {
    cwd: projectRoot,
    env: {
      ...process.env,
      DATABASE_URL: dbUrl,
    },
    stdio: 'inherit',
  });

  console.log('Test database setup complete.');
}