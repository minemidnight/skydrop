#!/usr/bin/env tsx

/**
 * SkyDrop Image Builder
 * Consolidates build-local-image.sh and build-dev-image.sh into a single, robust TypeScript script
 * Handles building Docker images for different environments
 */

import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { join } from 'path';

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
    // Ensure we are at the monorepo root
    this.projectRoot = process.cwd();
    if (!existsSync(join(this.projectRoot, 'pnpm-workspace.yaml'))) {
      throw new Error('Must run from the monorepo root directory.');
    }
  }

  private log(message: string, level: 'info' | 'warn' | 'error' = 'info') {
    const timestamp = new Date().toISOString();
    const prefix = level === 'error' ? '❌' : level === 'warn' ? '⚠️' : '✅';
    console.log(`${prefix} [${timestamp}] ${message}`);
  }

  private validateEnvironment() {
    const requiredFiles = [
      'apps/web/package.json',
      'apps/api/package.json',
      'infrastructure/local/web/web-deployment.yaml',
      'infrastructure/local/api/api-deployment.yaml',
    ];

    for (const file of requiredFiles) {
      if (!existsSync(join(this.projectRoot, file))) {
        throw new Error(`Required file not found: ${file}`);
      }
    }
  }

  private getImageName(
    service: string,
    environment: string,
    tag?: string
  ): string {
    const baseTag = tag ?? environment;
    return `skydrop-${service}:${baseTag}`;
  }

  private buildBaseImage(): void {
    const depsImageName = 'skydrop-base-deps:latest';
    const prodImageName = 'skydrop-base-prod:latest';
    const dockerfilePath = join(this.projectRoot, 'Dockerfile.base');

    if (!existsSync(dockerfilePath)) {
      throw new Error(`Base Dockerfile not found: ${dockerfilePath}`);
    }

    // Build the dependencies stage first
    this.log(`Building base dependencies image: ${depsImageName}`);

    const depsBuildArgs: string[] = [
      'docker',
      'build',
      '-f',
      dockerfilePath,
      '-t',
      depsImageName,
      '--target',
      'deps',
    ];

    depsBuildArgs.push('.');

    try {
      execSync(depsBuildArgs.join(' '), {
        stdio: 'inherit',
        cwd: this.projectRoot,
      });
      this.log(`Successfully built dependencies base image: ${depsImageName}`);
    } catch (error) {
      this.log(`Failed to build dependencies base image: ${error}`, 'error');
      throw error;
    }

    // Build the production base stage
    this.log(`Building production base image: ${prodImageName}`);

    const prodBuildArgs: string[] = [
      'docker',
      'build',
      '-f',
      dockerfilePath,
      '-t',
      prodImageName,
      '--target',
      'prod-base',
    ];

    prodBuildArgs.push('.');

    try {
      execSync(prodBuildArgs.join(' '), {
        stdio: 'inherit',
        cwd: this.projectRoot,
      });
      this.log(`Successfully built production base image: ${prodImageName}`);
    } catch (error) {
      this.log(`Failed to build production base image: ${error}`, 'error');
      throw error;
    }
  }

  private buildDockerImage(service: string, options: BuildOptions): void {
    const imageName = this.getImageName(
      service,
      options.environment,
      options.tag
    );
    const dockerfilePath = join(this.projectRoot, `apps/${service}/Dockerfile`);

    if (!existsSync(dockerfilePath)) {
      throw new Error(`Dockerfile not found for ${service}: ${dockerfilePath}`);
    }

    this.log(`Building ${service} image: ${imageName}`);

    const buildArgs: string[] = [
      'docker',
      'build',
      '-f',
      dockerfilePath,
      '-t',
      imageName,
      '--build-arg',
      `NODE_ENV=${options.environment}`,
      '--build-arg',
      `BUILD_TARGET=${options.environment}`,
    ];

    if (options.cache) {
      buildArgs.push('--cache-from', `${imageName}-cache`);
    }

    if (options.registry) {
      const registryImage = `${options.registry}/${imageName}`;
      buildArgs.push('-t', registryImage);
    }

    buildArgs.push('.');

    try {
      execSync(buildArgs.join(' '), {
        stdio: 'inherit',
        cwd: this.projectRoot,
      });
      this.log(`Successfully built ${imageName}`);
    } catch (error) {
      this.log(`Failed to build ${imageName}: ${error}`, 'error');
      throw error;
    }
  }

  private importToK3d(service: string, options: BuildOptions): void {
    const imageName = this.getImageName(
      service,
      options.environment,
      options.tag
    );

    this.log(`Importing ${imageName} to k3d cluster 'skydrop'`);

    try {
      execSync(`k3d image import ${imageName} -c skydrop`, {
        stdio: 'inherit',
      });
      this.log(`Successfully imported ${imageName} to k3d`);
    } catch (error) {
      this.log(`Failed to import ${imageName} to k3d: ${error}`, 'error');
      throw error;
    }
  }

  private pushImage(service: string, options: BuildOptions): void {
    if (!options.registry) {
      throw new Error('Registry required for push operation');
    }

    const imageName = this.getImageName(
      service,
      options.environment,
      options.tag
    );
    const registryImage = `${options.registry}/${imageName}`;

    this.log(`Pushing ${registryImage}`);

    try {
      execSync(`docker push ${registryImage}`, {
        stdio: 'inherit',
      });
      this.log(`Successfully pushed ${registryImage}`);
    } catch (error) {
      this.log(`Failed to push ${registryImage}: ${error}`, 'error');
      throw error;
    }
  }

  async build(options: BuildOptions): Promise<void> {
    try {
      this.validateEnvironment();

      // Build the base image first to share common layers
      this.log('Building shared base image for layer optimization...');
      this.buildBaseImage();

      const servicesToBuild =
        options.service === 'all' ? ['web', 'api'] : [options.service];

      for (const service of servicesToBuild) {
        this.buildDockerImage(service, options);

        if (options.environment === 'local') {
          this.importToK3d(service, options);
        }

        if (options.push && options.registry) {
          this.pushImage(service, options);
        }
      }

      this.log(
        `Build completed successfully for environment: ${options.environment}`
      );
    } catch (error) {
      this.log(`Build failed: ${error}`, 'error');
      process.exit(1);
    }
  }
}

// CLI Interface
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
SkyDrop Image Builder

Usage:
  tsx infrastructure/scripts/build-images.ts <environment> [options]

Environments:
  local     Build for local k3d development (imports to cluster)
  dev       Build for development environment
  staging   Build for staging environment
  prod      Build for production environment

Options:
  --service <web|api|all>    Service to build (default: all)
  --registry <url>           Container registry URL
  --tag <tag>               Custom image tag
  --push                    Push to registry after build
  --no-cache               Disable Docker build cache

Examples:
  tsx infrastructure/scripts/build-images.ts local
  tsx infrastructure/scripts/build-images.ts local --service web
  tsx infrastructure/scripts/build-images.ts prod --registry registry.skydrop.zone --push
`);
    process.exit(0);
  }

  const environment = args[0] as BuildOptions['environment'];

  if (!['local', 'dev', 'staging', 'prod'].includes(environment)) {
    console.error('❌ Invalid environment. Use: local, dev, staging, or prod');
    process.exit(1);
  }

  // Initialize with defaults to satisfy the strict type
  const options: BuildOptions = {
    environment,
    service: 'all',
    push: false,
    cache: true,
  };

  // Parse options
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

  const builder = new ImageBuilder();
  await builder.build(options);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
