import { Command } from 'commander';
import { execa } from 'execa';
import ora, { Ora } from 'ora';

import logger from '../lib/logger.js';
import { validateLocalSecretsManifest } from '../lib/secret-validation.js';

interface DeployOptions {
  force?: boolean;
  skipBuild?: boolean;
}

async function buildAndImportImages(spinner: Ora): Promise<void> {
  spinner.start('Building and importing local container images...');
  try {
    await execa(
      'npx',
      [
        'tsx',
        'infrastructure/scripts/build-images.ts',
        'local',
        '--service',
        'all',
      ],
      { stdio: 'pipe' }
    );
    spinner.succeed('Container images built and imported to k3d.');
  } catch (error) {
    spinner.fail('Failed to build container images.');
    throw error;
  }
}

async function deployToCluster(
  spinner: Ora,
  options: DeployOptions
): Promise<void> {
  spinner.start('Applying Kubernetes manifests with Kustomize...');
  try {
    const applyArgs = ['apply', '-k', 'infrastructure/local'];
    if (options.force) {
      applyArgs.push('--force');
    }
    await execa('kubectl', applyArgs, { stdio: 'pipe' });
    spinner.succeed('Manifests deployed to cluster.');
  } catch (error) {
    spinner.fail('Failed to deploy manifests.');
    throw error;
  }
}

async function verifyDeployment(spinner: Ora): Promise<void> {
  spinner.start('Verifying deployment readiness...');
  try {
    const deployments = ['skydrop-web', 'skydrop-api', 'postgres', 'traefik'];
    for (const dep of deployments) {
      spinner.text = `Waiting for ${dep} deployment...`;
      await execa(
        'kubectl',
        [
          'rollout',
          'status',
          `deployment/${dep}`,
          '-n',
          'skydrop',
          '--timeout=300s',
        ],
        { stdio: 'pipe' }
      );
    }
    spinner.succeed('All deployments are ready.');
  } catch {
    spinner.warn('Deployment verification failed. Check pod status manually.');
  }
}

export function deployCommand(program: Command) {
  program
    .command('deploy')
    .description('🚀 Build and deploy applications to the local k3d cluster')
    .option('--force', 'Force redeployment of resources')
    .option('--skip-build', 'Skip building container images')
    .action(async (options: DeployOptions) => {
      const spinner = ora({
        text: 'Starting deployment...',
        stream: process.stdout,
      }).start();
      try {
        validateLocalSecretsManifest();

        if (!options.skipBuild) {
          await buildAndImportImages(spinner);
        } else {
          spinner.info('Skipping image build as requested.');
        }

        await deployToCluster(spinner, options);
        await verifyDeployment(spinner);

        logger.info('\n✅ Deployment successful!');
        logger.info(
          '🌐 Access your application at: https://app.local.skydrop.zone:47281'
        );
      } catch (error) {
        spinner.fail('Deployment failed.');
        logger.error((error as Error).message);
        process.exit(1);
      }
    });
}
