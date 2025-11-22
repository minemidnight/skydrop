#!/usr/bin/env tsx

import { execSync, spawn } from 'child_process';

function log(message: string) {
  console.log(`[E2E-Local] ${message}`);
}

async function main() {
  log('Starting local E2E test setup...');

  // 1. Port forward Postgres
  log('Port forwarding Postgres...');
  const pf = spawn('kubectl', ['port-forward', '-n', 'skydrop', 'svc/postgres', '5432:5432'], {
    stdio: 'ignore',
  });

  // Wait for port forward
  await new Promise(resolve => setTimeout(resolve, 3000));

  try {
    // 2. Push schema and seed DB
    log('Pushing schema and seeding database...');
    execSync('pnpm --filter @skydrop/db db:push', {
      env: { ...process.env, DATABASE_URL: 'postgresql://skydrop:skydrop@localhost:5432/skydrop' },
      stdio: 'inherit',
    });
    execSync('pnpm --filter @skydrop/db db:seed', {
      env: { ...process.env, DATABASE_URL: 'postgresql://skydrop:skydrop@localhost:5432/skydrop' },
      stdio: 'inherit',
    });

    // 3. Run Playwright
    log('Running Playwright tests...');
    execSync('pnpm test:e2e', {
      env: {
        ...process.env,
        E2E_SKIP_LOCAL_SETUP: '1',
        E2E_KUBERNETES_NAMESPACE: 'skydrop',
        PLAYWRIGHT_APP_URL: 'https://app.127.0.0.1.nip.io:47281',
        PLAYWRIGHT_API_URL: 'https://api.127.0.0.1.nip.io:47281',
        NODE_TLS_REJECT_UNAUTHORIZED: '0',
      },
      stdio: 'inherit',
    });
    
    log('Tests passed!');
  } catch (error) {
    log('Tests failed.');
    process.exit(1);
  } finally {
    pf.kill();
  }
}

main();
