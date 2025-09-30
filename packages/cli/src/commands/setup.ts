import { existsSync, mkdirSync } from 'fs';

import { SKYDROP_DOMAINS, HOSTS_MARKER } from '@skydrop/shared';
import { Command } from 'commander';
import { execa } from 'execa';
import inquirer from 'inquirer';
import ora from 'ora';

import { validateLocalSecretsManifest } from '../lib/secret-validation.js';

interface SetupOptions {
  force?: boolean;
  skipDeps?: boolean;
  minimal?: boolean;
}

async function preflightCheck(
  spinner: ReturnType<typeof ora>,
  options: SetupOptions
): Promise<void> {
  spinner.start('Running preflight checks...');

  // Check if setup already exists
  if (!options.force) {
    try {
      await execa('k3d', ['cluster', 'get', 'skydrop'], { stdio: 'pipe' });

      spinner.stop();
      const { shouldContinue } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'shouldContinue',
          message: 'Infrastructure already exists. Continue anyway?',
          default: false,
        },
      ]);

      if (!shouldContinue) {
        process.exit(0);
      }

      spinner.start('Continuing preflight checks...');
    } catch {
      // Cluster doesn't exist, continue with setup
    }
  }

  // Check available disk space
  try {
    const { stdout } = await execa('df', ['-h', '.'], { stdio: 'pipe' });
    const lines = stdout.split('\n');
    const dataLine = lines[1];
    if (!dataLine) {
      throw new Error('Unable to parse disk space information');
    }
    const available = dataLine.split(/\s+/)[3];
    if (!available) {
      throw new Error('Unable to parse available disk space');
    }

    // Parse available space (rough check)
    const availableNum = parseInt(available);
    if (availableNum < 2) {
      // Less than 2GB
      spinner.warn('Low disk space detected. Setup may fail.');
    }
  } catch {
    // Non-critical, continue
  }

  spinner.succeed('Preflight checks completed');
}

async function installPrerequisites(
  spinner: ReturnType<typeof ora>,
  options: SetupOptions
): Promise<void> {
  if (options.skipDeps) {
    spinner.info('Skipping dependency installation');
    return;
  }

  spinner.start('Checking prerequisites...');

  const tools = [
    {
      name: 'docker',
      check: ['--version'],
      install: 'https://docs.docker.com/get-docker/',
    },
    {
      name: 'kubectl',
      check: ['version', '--client'],
      install: 'https://kubernetes.io/docs/tasks/tools/',
    },
    {
      name: 'k3d',
      check: ['version'],
      install:
        'curl -s https://raw.githubusercontent.com/k3d-io/k3d/main/install.sh | bash',
    },
    {
      name: 'mkcert',
      check: ['-version'],
      install:
        'brew install mkcert (macOS) or https://github.com/FiloSottile/mkcert',
    },
  ];

  const missing: Array<{ name: string; install: string }> = [];

  for (const tool of tools) {
    try {
      await execa(tool.name, tool.check, { stdio: 'pipe' });
    } catch {
      missing.push({ name: tool.name, install: tool.install });
    }
  }

  if (missing.length > 0) {
    spinner.fail();
    throw new Error('Please install missing tools and run setup again');
  }

  spinner.succeed('All prerequisites installed');
}

async function setupNetworking(spinner: ReturnType<typeof ora>): Promise<void> {
  // Generate SSL certificates
  spinner.start('Setting up SSL certificates...');

  const certsDir = 'infrastructure/local/certs';
  if (!existsSync(certsDir)) {
    mkdirSync(certsDir, { recursive: true });
  }

  try {
    // Initialize mkcert
    await execa('mkcert', ['-install'], { stdio: 'pipe' });

    // Generate certificates
    const domains = [...SKYDROP_DOMAINS];

    await execa(
      'mkcert',
      [
        '-cert-file',
        `${certsDir}/tls.crt`,
        '-key-file',
        `${certsDir}/tls.key`,
        ...domains,
      ],
      { stdio: 'pipe' }
    );

    spinner.succeed('SSL certificates generated');
  } catch (error) {
    spinner.fail('SSL certificate generation failed');
    throw error;
  }

  // Update hosts file
  spinner.start('Updating hosts file...');

  try {
    const hostsEntries = SKYDROP_DOMAINS.map(
      (domain: string) => `127.0.0.1 ${domain}`
    ).join('\n');

    // Check if entries already exist
    const hostsFile =
      process.platform === 'win32'
        ? 'C:\\Windows\\System32\\drivers\\etc\\hosts'
        : '/etc/hosts';

    try {
      const { readFileSync } = await import('fs');
      const currentHosts = readFileSync(hostsFile, 'utf8');

      if (currentHosts.includes(HOSTS_MARKER)) {
        spinner.info('Hosts file already contains SkyDrop entries');
      } else {
        // Need to add entries
        const hostsContent = `\n${HOSTS_MARKER}\n${hostsEntries}\n${HOSTS_MARKER} End\n`;

        if (process.platform !== 'win32') {
          // Stop spinner before sudo prompt to avoid hanging
          spinner.stop();

          await execa('sudo', ['tee', '-a', hostsFile], {
            input: hostsContent,
            stdio: ['pipe', 'inherit', 'inherit'],
          });
        } else {
          // Windows hosts file update
          const fs = await import('fs');
          fs.writeFileSync(hostsFile, hostsContent, { flag: 'a' });
          spinner.succeed('Hosts file updated');
        }
      }
    } catch {
      spinner.stop();
    }
  } catch (error) {
    spinner.fail('Hosts file update failed');
    throw error;
  }
}

async function setupCluster(spinner: ReturnType<typeof ora>): Promise<void> {
  spinner.start('Creating k3d cluster...');

  try {
    // Check if cluster already exists
    try {
      await execa('k3d', ['cluster', 'get', 'skydrop'], { stdio: 'pipe' });
      spinner.succeed('Using existing cluster');
      return;
    } catch {
      // Cluster doesn't exist, continue with creation
    }

    // Create cluster with configuration
    await execa(
      'k3d',
      [
        'cluster',
        'create',
        'skydrop',
        '--config',
        'infrastructure/local/k3d-config.yaml',
      ],
      { stdio: 'pipe' }
    );

    // Wait for cluster to be ready
    spinner.text = 'Waiting for cluster to be ready...';
    let retries = 30;
    while (retries > 0) {
      try {
        const { stdout } = await execa(
          'kubectl',
          ['get', 'nodes', '--no-headers'],
          { stdio: 'pipe' }
        );

        const nodes = stdout.trim().split('\n');
        const readyNodes = nodes.filter(node => node.includes(' Ready '));

        if (readyNodes.length === nodes.length && nodes.length > 0) {
          break;
        }
      } catch {
        // Continue waiting
      }

      retries--;
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    if (retries === 0) {
      throw new Error('Cluster failed to become ready within timeout');
    }

    spinner.succeed('k3d cluster created and ready');
  } catch (error) {
    spinner.fail('Cluster creation failed');
    throw error;
  }
}

async function deployApps(spinner: ReturnType<typeof ora>): Promise<void> {
  spinner.start('Building application image...');

  try {
    // Build and import the local app image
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
    spinner.succeed('Application image built and imported');

    spinner.start('Deploying applications...');
    // Deploy in correct order
    const manifests = [
      'infrastructure/local/namespace.yaml',
      'infrastructure/local/secrets/local-secrets.yaml',
      'infrastructure/local/postgres/postgres-secret.yaml',
      'infrastructure/local/postgres/postgres-pvc.yaml',
      'infrastructure/local/postgres/postgres-deployment.yaml',
      'infrastructure/local/postgres/postgres-service.yaml',
      'infrastructure/local/web/web-deployment.yaml',
      'infrastructure/local/web/web-service.yaml',
      'infrastructure/local/api/api-deployment.yaml',
      'infrastructure/local/api/api-service.yaml',
      'infrastructure/local/traefik/traefik-crds.yaml',
      'infrastructure/local/traefik/traefik-deployment.yaml',
      'infrastructure/local/traefik/traefik-service.yaml',
      'infrastructure/local/ingress.yaml',
    ];

    for (const manifest of manifests) {
      if (existsSync(manifest)) {
        await execa('kubectl', ['apply', '-f', manifest], { stdio: 'pipe' });
      }
    }

    // Create TLS secret (delete existing first)
    try {
      await execa(
        'kubectl',
        ['delete', 'secret', 'skydrop-tls', '-n', 'skydrop'],
        { stdio: 'pipe' }
      );
    } catch {
      // Secret doesn't exist, continue
    }

    await execa(
      'kubectl',
      [
        'create',
        'secret',
        'tls',
        'skydrop-tls',
        '--cert=infrastructure/local/certs/tls.crt',
        '--key=infrastructure/local/certs/tls.key',
        '-n',
        'skydrop',
      ],
      { stdio: 'pipe' }
    );

    // Wait for deployments to be ready
    spinner.text = 'Waiting for applications to start...';

    const deployments = ['postgres', 'skydrop-web', 'skydrop-api', 'traefik'];
    for (const deployment of deployments) {
      await execa(
        'kubectl',
        [
          'wait',
          '--for=condition=ready',
          'pod',
          '-l',
          `app.kubernetes.io/name=${deployment === 'postgres' ? 'postgresql' : deployment}`,
          '-n',
          'skydrop',
          '--timeout=300s',
        ],
        { stdio: 'pipe' }
      );
    }

    spinner.succeed('Applications deployed and ready');

    // Run database migrations
    spinner.start('Running database migrations...');
    try {
      await execa(
        'kubectl',
        [
          'run',
          'prisma-migrate',
          '--image=skydrop-app:local',
          '--rm',
          '-i',
          '--restart=Never',
          '-n',
          'skydrop',
          '--',
          'sh',
          '-c',
          'cd /app && npx prisma migrate deploy && npx prisma db seed',
        ],
        { stdio: 'pipe' }
      );
      spinner.succeed('Database migrations completed');
    } catch {
      spinner.warn(
        'Database migrations failed - you may need to run them manually'
      );
    }
  } catch (error) {
    spinner.fail('Application deployment failed');
    throw error;
  }
}

function displaySuccess(): void {
  // Pure function for displaying success message
}

export function setupCommand(program: Command) {
  program
    .command('setup')
    .alias('init')
    .description('🏗️  Complete infrastructure setup')
    .option('-f, --force', 'Force setup even if already configured')
    .option('--skip-deps', 'Skip dependency installation')
    .option('-m, --minimal', 'Minimal setup (no monitoring)')
    .action(async (options: SetupOptions) => {
      const spinner = ora();

      try {
        // Pre-flight checks
        await preflightCheck(spinner, options);

        // Install prerequisites
        await installPrerequisites(spinner, options);

        // Setup certificates and networking
        await setupNetworking(spinner);

        // Create and configure cluster
        await setupCluster(spinner);

        // Deploy applications
        validateLocalSecretsManifest();
        await deployApps(spinner);

        // Success message
        displaySuccess();
      } catch {
        spinner.fail();
        process.exit(1);
      }
    });
}
