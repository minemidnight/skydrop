import { rmSync } from 'fs';
import { join } from 'path';

// This function is executed once after all test suites.
export default async function teardown() {
  console.warn('\nTearing down ephemeral test database...');
  try {
    // Use rmSync with force: true to ignore errors if files don't exist.
    // This ensures a clean exit even if the setup phase failed.
    rmSync(join(__dirname, './test.db'), { force: true });
    rmSync(join(__dirname, './test.db-journal'), { force: true });
  } catch (error) {
    // This catch block is a fallback, but rmSync with force should prevent it.
    console.error('Failed to clean up test database files:', error);
  }
  console.warn('Test database torn down successfully.');
}
