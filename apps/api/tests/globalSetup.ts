import { execSync } from 'child_process';
import { rmSync } from 'fs';
import { join } from 'path';

// This function is executed once before all tests suites.
export default async function setup() {
  console.warn('\nSetting up ephemeral test database...');

  // Define paths
  const dbUrl = `file:${join(__dirname, './test.db')}`;
  const testSchemaPath = join(__dirname, './test-schema.prisma');
  const projectRoot = join(__dirname, '../../..');

  // Clean up any existing test files except the schema
  rmSync(join(__dirname, './test.db'), { force: true });
  rmSync(join(__dirname, './test.db-journal'), { force: true });

  process.env.DATABASE_URL = dbUrl;

  // Check if test schema already exists with content
  const fs = require('fs');
  if (!fs.existsSync(testSchemaPath) || fs.readFileSync(testSchemaPath, 'utf8').trim().length === 0) {
    // Create test schema with SQLite and copy all model files
    let testSchema = `// Test schema - uses existing multi-file models
datasource db {
  provider = "sqlite"
  url      = "${dbUrl}"
}

generator client {
  provider      = "prisma-client-js"
  binaryTargets = ["native"]
}

// Models from existing schema files
`;

    // Copy all model files content
    const modelFiles = [
      'base.prisma',
      'user.prisma',
      'session.prisma',
      'magic-link.prisma',
      'saved-dropzone.prisma',
      'dropzone.prisma',
      'review.prisma',
      'listing.prisma',
      'submission.prisma',
      'external-data.prisma',
      'api.prisma',
      'key.prisma',
      'audit-log.prisma',
      'subscription.prisma'
    ];

    for (const modelFile of modelFiles) {
      const modelPath = join(projectRoot, 'packages/db/prisma/models', modelFile);
      if (fs.existsSync(modelPath)) {
        const content = fs.readFileSync(modelPath, 'utf8');
        testSchema += '\n\n' + content;
      }
    }

    // Write the test schema
    fs.writeFileSync(testSchemaPath, testSchema);
  } else {
    // Update the database URL in existing schema
    let existingSchema = fs.readFileSync(testSchemaPath, 'utf8');
    existingSchema = existingSchema.replace(/url\s*=\s*"[^"]*"/, `url = "${dbUrl}"`);
    fs.writeFileSync(testSchemaPath, existingSchema);
  }

  console.warn('Created test schema with model file references');

  // Generate Prisma client for the test schema
  execSync(`npx prisma generate --schema=${testSchemaPath}`, {
    cwd: projectRoot,
    env: {
      ...process.env,
      DATABASE_URL: dbUrl,
    },
    stdio: 'inherit',
  });

  console.warn('Generated Prisma client for test schema');

  // Push the schema to create the SQLite database
  execSync(`npx prisma db push --schema=${testSchemaPath} --accept-data-loss`, {
    cwd: projectRoot,
    env: {
      ...process.env,
      DATABASE_URL: dbUrl,
    },
    stdio: 'inherit',
  });

  console.warn('Test database setup complete.');
}
