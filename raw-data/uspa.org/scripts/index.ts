#!/usr/bin/env tsx

import { fetchAllPages } from './fetch-dropzones';
import { saveProcessedData } from './process-dropzones';
import { analyzeData } from './analyze-dropzones';
import { generateSeedFile } from './seed-generator';

async function main() {
  const command = process.argv[2];

  switch (command) {
    case 'fetch':
      console.log('🚀 Fetching USPA dropzone data...\n');
      await fetchAllPages();
      break;

    case 'process':
      console.log('⚙️ Processing USPA dropzone data...\n');
      saveProcessedData();
      break;

    case 'analyze':
      console.log('📊 Analyzing USPA dropzone data...\n');
      analyzeData();
      break;

    case 'seed':
      console.log('🌱 Generating Prisma seed file...\n');
      generateSeedFile();
      break;

    case 'all':
      console.log('🔄 Running complete USPA data pipeline...\n');
      await fetchAllPages();
      console.log('\n' + '='.repeat(50) + '\n');
      saveProcessedData();
      console.log('\n' + '='.repeat(50) + '\n');
      analyzeData();
      console.log('\n' + '='.repeat(50) + '\n');
      generateSeedFile();
      break;

    default:
      console.log('USPA Dropzone Data Tools');
      console.log('========================');
      console.log('');
      console.log('Usage: tsx index.ts <command>');
      console.log('');
      console.log('Commands:');
      console.log('  fetch    - Fetch raw data from USPA API');
      console.log('  process  - Process raw data into clean format');
      console.log('  analyze  - Analyze processed data');
      console.log('  seed     - Generate Prisma seed file from processed data');
      console.log(
        '  all      - Run complete pipeline (fetch + process + analyze + seed)'
      );
      console.log('');
      console.log('Examples:');
      console.log('  tsx index.ts fetch');
      console.log('  tsx index.ts all');
      break;
  }
}

main().catch(console.error);
