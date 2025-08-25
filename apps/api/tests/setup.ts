import { execSync } from 'child_process';
import { resolve } from 'path';
import { unlinkSync } from 'fs';

import { config } from 'dotenv';

// Load test environment variables
config({ path: resolve(__dirname, '../../../.env.test') });

// Clean up any existing test database
try {
  unlinkSync(resolve(__dirname, '../../../packages/db/test.db'));
} catch {
  // File doesn't exist, that's fine
}

// Set up test database
try {
  const fs = require('fs');
  const schemaPath = resolve(
    __dirname,
    '../../../packages/db/prisma/models/schema.prisma'
  );
  const backupPath = resolve(
    __dirname,
    '../../../packages/db/prisma/models/schema.prisma.backup'
  );

  // Backup original schema
  const originalSchema = fs.readFileSync(schemaPath, 'utf8');
  fs.writeFileSync(backupPath, originalSchema);

  // Create test schema with SQLite
  const testSchema = originalSchema
    .replace('provider = "postgresql"', 'provider = "sqlite"')
    .replace('binaryTargets = ["native", "rhel-openssl-3.0.x"]', '');

  fs.writeFileSync(schemaPath, testSchema);

  // Generate Prisma client for SQLite
  execSync('cd packages/db && npx prisma generate', {
    stdio: 'inherit',
    cwd: resolve(__dirname, '../../..'),
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
  });

  // Push schema to test database
  execSync('cd packages/db && npx prisma db push --accept-data-loss', {
    stdio: 'inherit',
    cwd: resolve(__dirname, '../../..'),
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
  });

  // Restore original schema
  fs.writeFileSync(schemaPath, originalSchema);
  fs.unlinkSync(backupPath);
} catch (error) {
  // eslint-disable-next-line no-console
  console.error('Failed to set up test database:', error);

  // Try to restore original schema if it exists
  const fs = require('fs');
  const schemaPath = resolve(
    __dirname,
    '../../../packages/db/prisma/models/schema.prisma'
  );
  const backupPath = resolve(
    __dirname,
    '../../../packages/db/prisma/models/schema.prisma.backup'
  );

  try {
    if (fs.existsSync(backupPath)) {
      const originalSchema = fs.readFileSync(backupPath, 'utf8');
      fs.writeFileSync(schemaPath, originalSchema);
      fs.unlinkSync(backupPath);
    }
  } catch (restoreError) {
    console.error('Failed to restore original schema:', restoreError);
  }

  process.exit(1);
}
