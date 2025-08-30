#!/usr/bin/env tsx

/**
 * SkyDrop Image Builder
 * A robust TypeScript script to build and manage Docker images for all environments.
 */

import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';

interface BuildOptions {
  environment: 'local' | 'dev' | 'staging' | 'prod';
  service: 'web' | 'api' | 'all';
  registry?: string;
  tag?: string;
  push: boolean;
  cache: boolean;
}

class ImageBuilder {
  private projectRoot: string;

  constructor() {
    this.projectRoot = this.findProjectRoot();
  }

  private findProjectRoot(): string {
    let currentDir = process.cwd();
    while (currentDir !== '/') {
      if (existsSync(join(currentDir, 'pnpm-workspace.yaml'))) {
        return currentDir;
      }
      currentDir = join(currentDir, '..');
    }
    throw new Error('Must be run from within the monorepo.');
  }

  private log(message: string, level: 'info' | 'warn' | 'error' = 'info') {
    const timestamp = new Date().toISOString();
    const prefix = level === 'error' ? '❌' : level === 'warn' ? '⚠️' : '✅';
    console.log(`${prefix} [${timestamp}] ${message}`);
  }

  private getFullImageName(service: string, options: BuildOptions): string {
    const baseTag = options.tag ?? options.environment;
    const imageName = `skydrop-${service}:${baseTag}`;
    return options.registry ? `${options.registry}/${imageName}` : imageName;
  }

  private buildBaseImages(): void {
    const depsImageName = 'skydrop-base-deps:latest';
    const prodImageName = 'skydrop-base-prod:latest';
    const dockerfilePath = join(this.projectRoot, 'Dockerfile.base');

    this.log('Building base images for layer caching...');

    // Build the 'deps' stage
    this.log(`Building dependency base image: ${depsImageName}`);
    execSync(
      `docker build -f ${dockerfilePath} -t ${depsImageName} --target deps .`,
      { stdio: 'inherit', cwd: this.projectRoot }
    );

    // Build the 'prod-base' stage
    this.log(`Building production base image: ${prodImageName}`);
    execSync(
      `docker build -f ${dockerfilePath} -t ${prodImageName} --target prod-base .`,
      { stdio: 'inherit', cwd: this.projectRoot }
    );

    this.log('Base images built successfully.');
  }

  private buildServiceImage(
    service: 'web' | 'api',
    options: BuildOptions
  ): void {
    const imageName = `skydrop-${service}:${options.tag ?? options.environment}`;
    const fullImageName = this.getFullImageName(service, options);
    const dockerfilePath = join(this.projectRoot, `apps/${service}/Dockerfile`);

    this.log(`Building ${service} image: ${fullImageName}`);

    const buildArgs = [
      'docker',
      'build',
      '-f',
      dockerfilePath,
      '-t',
      imageName,
    ];

    if (options.registry) {
      buildArgs.push('-t', fullImageName);
    }

    if (!options.cache) {
      buildArgs.push('--no-cache');
    }

    buildArgs.push('.');

    execSync(buildArgs.join(' '), {
      stdio: 'inherit',
      cwd: this.projectRoot,
    });

    this.log(`Successfully built ${fullImageName}`);
  }

  private importToK3d(service: string, options: BuildOptions): void {
    const imageName = `skydrop-${service}:${options.tag ?? options.environment}`;
    this.log(`Importing ${imageName} to k3d cluster 'skydrop'`);
    try {
      execSync(`k3d image import ${imageName} -c skydrop`, {
        stdio: 'inherit',
      });
      this.log(`Successfully imported ${imageName} to k3d`);
    } catch (error) {
      this.log(
        `Failed to import ${imageName} to k3d. Is the cluster running?`,
        'error'
      );
      throw error;
    }
  }

  private pushImage(service: string, options: BuildOptions): void {
    const fullImageName = this.getFullImageName(service, options);
    this.log(`Pushing ${fullImageName}`);
    execSync(`docker push ${fullImageName}`, { stdio: 'inherit' });
    this.log(`Successfully pushed ${fullImageName}`);
  }

  public async build(options: BuildOptions): Promise<void> {
    try {
      // Step 1: Build the shared base images first. This is crucial.
      this.buildBaseImages();

      // Step 2: Build the selected service(s).
      const servicesToBuild =
        options.service === 'all' ? ['web', 'api'] : [options.service];

      for (const service of servicesToBuild as ('web' | 'api')[]) {
        this.buildServiceImage(service, options);

        if (options.environment === 'local') {
          this.importToK3d(service, options);
        }

        if (options.push && options.registry) {
          this.pushImage(service, options);
        }
      }

      this.log(
        `Build process completed for service(s): ${servicesToBuild.join(', ')}`
      );
    } catch (error) {
      this.log(`Build failed: ${(error as Error).message}`, 'error');
      process.exit(1);
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
SkyDrop Image Builder

Usage:
  tsx infrastructure/scripts/build-images.ts <environment> [options]

Environments:
  local     Build for local k3d development (imports to cluster)
  dev       Build for a generic development environment
  staging   Build for the staging environment
  prod      Build for the production environment

Options:
  --service <web|api|all>    Service to build (default: all)
  --registry <url>           Container registry URL (e.g., ghcr.io/your-org)
  --tag <tag>                Custom image tag (defaults to environment name)
  --push                     Push to registry after build (requires --registry)
  --no-cache                 Disable Docker layer caching

Examples:
  tsx infrastructure/scripts/build-images.ts local
  tsx infrastructure/scripts/build-images.ts local --service web
  tsx infrastructure/scripts/build-images.ts prod --registry ghcr.io/skydrop --push
`);
    process.exit(0);
  }

  const environment = args[0] as BuildOptions['environment'];
  if (!['local', 'dev', 'staging', 'prod'].includes(environment)) {
    console.error('❌ Invalid environment. Use: local, dev, staging, or prod');
    process.exit(1);
  }

  const options: BuildOptions = {
    environment,
    service: 'all',
    push: false,
    cache: true,
  };

  for (let i = 1; i < args.length; i++) {
    const arg = args[i];
    const nextArg = args[i + 1];
    switch (arg) {
      case '--service':
        if (nextArg && !nextArg.startsWith('--')) {
          options.service = nextArg as BuildOptions['service'];
          i++;
        }
        break;
      case '--registry':
        if (nextArg && !nextArg.startsWith('--')) {
          options.registry = nextArg;
          i++;
        }
        break;
      case '--tag':
        if (nextArg && !nextArg.startsWith('--')) {
          options.tag = nextArg;
          i++;
        }
        break;
      case '--push':
        options.push = true;
        break;
      case '--no-cache':
        options.cache = false;
        break;
    }
  }

  if (options.push && !options.registry) {
    console.error('❌ --registry is required when using --push');
    process.exit(1);
  }

  const builder = new ImageBuilder();
  await builder.build(options);
}

if (
  import.meta.url.startsWith('file://') &&
  process.argv[1] === fileURLToPath(import.meta.url)
) {
  main();
}
