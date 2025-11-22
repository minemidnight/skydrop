#!/usr/bin/env tsx

import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';

/**
 * SkyDrop Local Infrastructure Setup
 * Orchestrates the setup of the local k3d cluster and deployment of services.
 */

const CLUSTER_NAME = 'skydrop';
const K3D_CONFIG = 'infrastructure/local/k3d-config.yaml';

function log(message: string, level: 'info' | 'warn' | 'error' = 'info') {
  const timestamp = new Date().toISOString();
  const prefix = level === 'error' ? '❌' : level === 'warn' ? '⚠️' : '✅';
  console.log(`${prefix} [${timestamp}] ${message}`);
}

function checkDependencies() {
  try {
    execSync('which k3d', { stdio: 'ignore' });
    execSync('which kubectl', { stdio: 'ignore' });
    execSync('which docker', { stdio: 'ignore' });
  } catch (error) {
    log('Missing dependencies. Please ensure k3d, kubectl, and docker are installed.', 'error');
    process.exit(1);
  }
}

function clusterExists(): boolean {
  try {
    const output = execSync('k3d cluster list -o json', { encoding: 'utf-8' });
    const clusters = JSON.parse(output);
    return clusters.some((c: any) => c.name === CLUSTER_NAME);
  } catch (error) {
    return false;
  }
}

function createCluster() {
  if (clusterExists()) {
    log(`Cluster '${CLUSTER_NAME}' already exists.`);
    return;
  }

  log(`Creating k3d cluster '${CLUSTER_NAME}'...`);
  try {
    execSync(`k3d cluster create --config ${K3D_CONFIG}`, { stdio: 'inherit' });
    log('Cluster created successfully.');
  } catch (error) {
    log('Failed to create cluster.', 'error');
    process.exit(1);
  }
}

function buildAndImportImages() {
  log('Building and importing images...');
  try {
    execSync('tsx infrastructure/scripts/build-images.ts local', { stdio: 'inherit' });
  } catch (error) {
    log('Failed to build/import images.', 'error');
    process.exit(1);
  }
}

function deployManifests() {
  log('Applying Kubernetes manifests...');
  try {
    // Ensure the namespace exists (though kustomization might handle it, it's safer to ensure)
    // execSync('kubectl create namespace skydrop --dry-run=client -o yaml | kubectl apply -f -', { stdio: 'inherit' });
    
    // Apply kustomization
    execSync('kubectl apply -k infrastructure/local', { stdio: 'inherit' });
    log('Manifests applied successfully.');
  } catch (error) {
    log('Failed to apply manifests.', 'error');
    process.exit(1);
  }
}

function waitForPods() {
  log('Waiting for pods to be ready...');
  try {
    execSync('kubectl wait --namespace skydrop --for=condition=ready pod --all --timeout=300s', { stdio: 'inherit' });
    log('All pods are ready!');
  } catch (error) {
    log('Timed out waiting for pods. Check logs with: kubectl logs -n skydrop <pod>', 'warn');
  }
}

function findProjectRoot(): string {
  let currentDir = process.cwd();
  while (currentDir !== '/') {
    if (existsSync(join(currentDir, 'pnpm-workspace.yaml'))) {
      return currentDir;
    }
    currentDir = join(currentDir, '..');
  }
  throw new Error('Must be run from within the monorepo.');
}

async function main() {
  try {
    const projectRoot = findProjectRoot();
    process.chdir(projectRoot);
  } catch (error) {
    log('Must be run from within the monorepo.', 'error');
    process.exit(1);
  }

  checkDependencies();
  createCluster();
  buildAndImportImages();
  deployManifests();
  waitForPods();

  log('\n🚀 Local environment is ready!');
  log('Web: https://app.local.skydrop.zone:47281');
  log('Admin: https://admin.local.skydrop.zone:47281');
  log('Traefik: https://traefik.local.skydrop.zone:47281');
}

if (import.meta.url.startsWith('file://') && process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
