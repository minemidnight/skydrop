import { Command } from 'commander';
import { execa } from 'execa';
import ora from 'ora';

import logger from '../lib/logger.js';

interface DeployOptions {
  force?: boolean;
  skipBuild?: boolean;
}

async function buildAndImportImages(spinner: ora.Ora): Promise<void> {
  spinner.start('Building and importing local container images...');
  try {
    await execa(
      'tsx',
      ['infrastructure/scripts/build-images.ts', 'local', '--service', 'all'],
      { stdio: 'pipe' }
    );
    spinner.succeed('Container images built and imported to k3d.');
  } catch (error) {
    spinner.fail('Failed to build container images.');
    throw error;
  }
}

async function deployToCluster(
  spinner: ora.Ora,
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

async function verifyDeployment(spinner: ora.Ora): Promise<void> {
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
  } catch (error) {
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
      const spinner = ora({ text: 'Starting deployment...', stream: process.stdout }).start();
      try {
        if (!options.skipBuild) {
          await buildAndImportImages(spinner);
        } else {
          spinner.info('Skipping image build as requested.');
        }

        await deployToCluster(spinner, options);
        await verifyDeployment(spinner);

        logger.info('\n✅ Deployment successful!');
        logger.info('🌐 Access your application at: https://app.local.skydrop.zone:47281');
      } catch (error) {
        spinner.fail('Deployment failed.');
        logger.error((error as Error).message);
        process.exit(1);
      }
    });
}```

#### Step 3: Refactor the `setup` Command

The `setup` command will now be much leaner. It will focus on environment preparation and then delegate the core deployment logic to the same functions used by the `deploy` command, ensuring consistency.

Replace the content of `packages/cli/src/commands/setup.ts` with this:

```typescript
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';

import { SKYDROP_DOMAINS, HOSTS_MARKER } from '@skydrop/shared/domains';
import { Command } from 'commander';
import { execa } from 'execa';
import inquirer from 'inquirer';
import ora from 'ora';

import logger from '../lib/logger.js';

interface SetupOptions {
  force?: boolean;
  skipDeps?: boolean;
}

async function checkPrerequisites(spinner: ora.Ora): Promise<void> {
  spinner.start('Checking for required tools (Docker, kubectl, k3d, mkcert)...');
  const tools = ['docker', 'kubectl', 'k3d', 'mkcert'];
  const missing: string[] = [];

  for (const tool of tools) {
    try {
      await execa(tool, ['--version'], { stdio: 'pipe' });
    } catch {
      missing.push(tool);
    }
  }

  if (missing.length > 0) {
    spinner.fail(`Missing required tools: ${missing.join(', ')}.`);
    logger.info('Please install them and try again.');
    process.exit(1);
  }
  spinner.succeed('All required tools are installed.');
}

async function setupCertificates(spinner: ora.Ora): Promise<void> {
  spinner.start('Generating local SSL certificates with mkcert...');
  try {
    const certsDir = 'infrastructure/local/certs';
    if (!existsSync(certsDir)) {
      mkdirSync(certsDir, { recursive: true });
    }
    await execa('mkcert', ['-install'], { stdio: 'pipe' });
    await execa(
      'mkcert',
      [
        '-cert-file', `${certsDir}/tls.crt`,
        '-key-file', `${certsDir}/tls.key`,
        ...SKYDROP_DOMAINS,
      ],
      { stdio: 'pipe' }
    );
    spinner.succeed('SSL certificates generated.');
  } catch (error) {
    spinner.fail('Failed to generate SSL certificates.');
    throw error;
  }
}

async function updateHostsFile(spinner: ora.Ora): Promise<void> {
  spinner.start('Updating /etc/hosts file...');
  const hostsEntries = SKYDROP_DOMAINS.map(domain => `127.0.0.1 ${domain}`).join('\n');
  const hostsBlock = `\n${HOSTS_MARKER}\n${hostsEntries}\n# End SkyDrop\n`;

  try {
    const hostsFile = '/etc/hosts';
    const currentHosts = readFileSync(hostsFile, 'utf8');

    if (currentHosts.includes(HOSTS_MARKER)) {
      spinner.succeed('Hosts file already configured for SkyDrop.');
      return;
    }

    spinner.stop();
    logger.info('Sudo privileges are required to update your /etc/hosts file.');
    await execa('sudo', ['tee', '-a', hostsFile], {
      input: hostsBlock,
      stdio: 'pipe',
    });
    spinner.start();
    spinner.succeed('Hosts file updated successfully.');
  } catch (error) {
    spinner.fail('Failed to update hosts file.');
    logger.error('Please add the following lines to your /etc/hosts file manually:');
    logger.info(hostsEntries);
  }
}

async function setupCluster(spinner: ora.Ora): Promise<void> {
  spinner.start('Creating k3d cluster...');
  try {
    await execa('k3d', ['cluster', 'get', 'skydrop'], { stdio: 'pipe' });
    spinner.succeed('k3d cluster "skydrop" already exists.');
  } catch {
    spinner.text = 'Creating new k3d cluster "skydrop"...';
    await execa(
      'k3d',
      ['cluster', 'create', 'skydrop', '--config', 'infrastructure/local/k3d-config.yaml'],
      { stdio: 'pipe' }
    );
    spinner.succeed('k3d cluster created.');
  }
}

async function deployLocalInfrastructure(spinner: ora.Ora): Promise<void> {
  spinner.start('Building and deploying local infrastructure...');
  try {
    // Use the logic from our deploy command
    await execa('pnpm', ['--filter', '@skydrop/cli', 'run', 'deploy'], { stdio: 'pipe' });
    spinner.succeed('Local infrastructure deployed successfully.');
  } catch (error) {
    spinner.fail('Failed to deploy local infrastructure.');
    throw error;
  }
}

export function setupCommand(program: Command) {
  program
    .command('setup')
    .alias('init')
    .description('🏗️  Run the complete local development setup')
    .option('--skip-deps', 'Skip dependency installation check')
    .action(async (options: SetupOptions) => {
      const spinner = ora({ text: 'Starting SkyDrop setup...', stream: process.stdout }).start();
      try {
        if (!options.skipDeps) {
          await checkPrerequisites(spinner);
        }
        await setupCertificates(spinner);
        await updateHostsFile(spinner);
        await setupCluster(spinner);
        await deployLocalInfrastructure(spinner);

        logger.info('\n🎉 Setup complete! Your SkyDrop environment is ready.');
        logger.info('🌐 Access your application at: https://app.local.skydrop.zone:47281');
      } catch (error) {
        spinner.fail('Setup process failed.');
        logger.error((error as Error).message);
        process.exit(1);
      }
    });
}