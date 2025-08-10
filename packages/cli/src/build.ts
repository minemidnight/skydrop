#!/usr/bin/env node

/**
 * Build script for SkyDrop CLI
 * Compiles TypeScript to JavaScript and sets up proper module structure
 */

import { execSync } from 'child_process';
import {
  existsSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  copyFileSync,
} from 'fs';
import { join } from 'path';

async function build() {
  console.log('🔨 Building SkyDrop CLI\n');

  try {
    // Clean dist directory
    console.log('🧹 Cleaning dist directory...');
    if (existsSync('dist')) {
      execSync('rm -rf dist', { stdio: 'inherit' });
    }
    mkdirSync('dist', { recursive: true });

    // Compile TypeScript
    console.log('📦 Compiling TypeScript...');
    execSync('tsc', { stdio: 'inherit' });

    // Copy package.json for version info
    console.log('📋 Copying package metadata...');
    copyFileSync('package.json', 'dist/package.json');

    // Make CLI executable
    console.log('🔧 Setting up executable...');
    const cliPath = join('dist', 'cli.js');
    if (existsSync(cliPath)) {
      const cliContent = readFileSync(cliPath, 'utf8');
      if (!cliContent.startsWith('#!/usr/bin/env node')) {
        writeFileSync(cliPath, '#!/usr/bin/env node\n' + cliContent);
      }
      execSync(`chmod +x ${cliPath}`);
    }

    console.log('\n✅ Build completed successfully!');
    console.log('📁 Output: dist/');
    console.log('🚀 Test with: node dist/cli.js --help');
  } catch (error) {
    console.error('\n❌ Build failed:', (error as Error).message);
    process.exit(1);
  }
}

// Run build if this script is executed directly
if (process.argv[1] && process.argv[1].endsWith('build.ts')) {
  build();
}

export { build };
