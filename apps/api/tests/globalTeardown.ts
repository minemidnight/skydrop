import { unlinkSync } from 'fs';
import { join } from 'path';

// This function is executed once after all tests suites.
export default async function teardown() {
  console.log('\nTearing down ephemeral test database...');
  try {
    // Clean up the SQLite database file and its journal file.
    unlinkSync(join(__dirname, './test.db'));
    unlinkSync(join(__dirname, './test.db-journal'));
  } catch (error) {
    // Ignore errors if files don't exist (e.g., if setup failed).
  }
  console.log('Test database torn down successfully.');
}