import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { execa } from 'execa';
import { existsSync } from 'fs';

interface DeployOptions {
  force?: boolean;
  watch?: boolean;
}

export function deployCommand(program: Command) {
  program
    .command('deploy')
    .description('🚀 Deploy applications to cluster')
    .option('-f, --force', 'Force redeployment')
    .option('-w, --watch', 'Watch for changes and auto-redeploy')
    .action(async (options: DeployOptions) => {
      const spinner = ora();

      try {
        console.log(chalk.blue.bold('\n🚀 Deploying to Cluster\n'));

        // Pre-deployment checks
        await preDeploymentChecks(spinner);

        // Build and deploy
        await buildApplication(spinner);
        await deployToCluster(spinner, options);

        // Post-deployment verification
        await verifyDeployment(spinner);

        displayDeploymentSuccess();

        if (options.watch) {
          await watchForChanges();
        }
      } catch (error) {
        spinner.fail();
        console.error(
          chalk.red.bold('\n❌ Deployment failed:'),
          (error as Error).message
        );

        console.log(chalk.yellow('\n🔧 Troubleshooting:'));
        console.log(chalk.gray('  • Check cluster: skydrop status'));
        console.log(chalk.gray('  • View logs: skydrop logs'));
        console.log(chalk.gray('  • Force rebuild: skydrop deploy --force'));

        process.exit(1);
      }
    });
}

async function preDeploymentChecks(
  spinner: ReturnType<typeof ora>
): Promise<void> {
  spinner.start('Running pre-deployment checks...');

  // Check if cluster is running
  try {
    await execa('kubectl', ['cluster-info'], { stdio: 'pipe' });
  } catch {
    spinner.fail();
    throw new Error(
      'Cluster is not running. Run "skydrop cluster start" first.'
    );
  }

  // Check if namespace exists
  try {
    await execa('kubectl', ['get', 'namespace', 'skydrop'], { stdio: 'pipe' });
  } catch {
    spinner.text = 'Creating namespace...';
    await execa(
      'kubectl',
      ['apply', '-f', 'infrastructure/local/namespace.yaml'],
      { stdio: 'pipe' }
    );
  }

  spinner.succeed('Pre-deployment checks completed');
}

async function buildApplication(
  spinner: ReturnType<typeof ora>
): Promise<void> {
  spinner.start('Building application...');

  try {
    // Check if we need to build
    const buildRequired = await checkIfBuildRequired();

    if (buildRequired) {
      // Build the Next.js application with Turbopack
      await execa('npm', ['run', 'build'], {
        cwd: process.cwd(),
        stdio: 'pipe',
      });

      // Build Docker image
      await execa(
        'docker',
        ['build', '-t', 'ghcr.io/minemidnight/skydrop:latest', '.'],
        { stdio: 'pipe' }
      );

      // Import image to k3d
      await execa(
        'k3d',
        [
          'image',
          'import',
          'ghcr.io/minemidnight/skydrop:latest',
          '-c',
          'skydrop',
        ],
        { stdio: 'pipe' }
      );
    } else {
      spinner.text = 'Application build up to date';
    }

    spinner.succeed('Application built and imported');
  } catch (error) {
    spinner.fail('Application build failed');
    throw error;
  }
}

async function deployToCluster(
  spinner: ReturnType<typeof ora>,
  options: DeployOptions
): Promise<void> {
  spinner.start('Deploying to cluster...');

  try {
    // Deploy manifests in order
    const manifests = [
      'infrastructure/local/postgres/postgres-secret.yaml',
      'infrastructure/local/postgres/postgres-pvc.yaml',
      'infrastructure/local/postgres/postgres-deployment.yaml',
      'infrastructure/local/postgres/postgres-service.yaml',
      'infrastructure/local/app/app-deployment.yaml',
      'infrastructure/local/app/app-service.yaml',
      'infrastructure/local/traefik/traefik-config.yaml',
      'infrastructure/local/traefik/traefik-deployment.yaml',
      'infrastructure/local/traefik/traefik-service.yaml',
      'infrastructure/local/ingress.yaml',
    ];

    for (const manifest of manifests) {
      if (existsSync(manifest)) {
        if (options.force) {
          // Force replacement
          await execa('kubectl', ['replace', '-f', manifest, '--force'], {
            stdio: 'pipe',
          });
        } else {
          await execa('kubectl', ['apply', '-f', manifest], { stdio: 'pipe' });
        }
      }
    }

    // Ensure TLS secret exists
    try {
      await execa(
        'kubectl',
        ['get', 'secret', 'skydrop-tls', '-n', 'skydrop'],
        { stdio: 'pipe' }
      );
    } catch {
      if (
        existsSync('infrastructure/local/certs/tls.crt') &&
        existsSync('infrastructure/local/certs/tls.key')
      ) {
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
      }
    }

    spinner.succeed('Manifests deployed to cluster');
  } catch (error) {
    spinner.fail('Deployment to cluster failed');
    throw error;
  }
}

async function verifyDeployment(
  spinner: ReturnType<typeof ora>
): Promise<void> {
  spinner.start('Verifying deployment...');

  try {
    // Wait for deployments to be ready
    const deployments = [
      { name: 'postgres', selector: 'app.kubernetes.io/name=postgresql' },
      { name: 'skydrop-app', selector: 'app.kubernetes.io/name=skydrop-app' },
      { name: 'traefik', selector: 'app.kubernetes.io/name=traefik' },
    ];

    for (const deployment of deployments) {
      spinner.text = `Waiting for ${deployment.name} to be ready...`;

      await execa(
        'kubectl',
        [
          'wait',
          '--for=condition=ready',
          'pod',
          '-l',
          deployment.selector,
          '-n',
          'skydrop',
          '--timeout=300s',
        ],
        { stdio: 'pipe' }
      );
    }

    // Test basic connectivity
    spinner.text = 'Testing connectivity...';
    let retries = 10;
    let connected = false;

    while (retries > 0 && !connected) {
      try {
        await execa(
          'curl',
          [
            '-k',
            '-s',
            '--connect-timeout',
            '3',
            'https://app.local.skydrop.dev/api/health',
          ],
          { stdio: 'pipe' }
        );
        connected = true;
      } catch {
        retries--;
        if (retries > 0) {
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
      }
    }

    if (connected) {
      spinner.succeed('Deployment verified - all services healthy');
    } else {
      spinner.warn('Deployment completed but connectivity test failed');
    }
  } catch (error) {
    spinner.warn('Deployment verification failed - check logs');
    console.log(chalk.yellow('💡 Services may still be starting up'));
  }
}

async function checkIfBuildRequired(): Promise<boolean> {
  // Simple check - always build for now
  // Could be enhanced to check file timestamps, git commits, etc.
  return true;
}

function displayDeploymentSuccess(): void {
  console.log(chalk.green.bold('\n🎉 Deployment completed successfully!\n'));

  console.log(chalk.cyan('🌐 Your applications are available at:'));
  console.log(chalk.blue('  • App:     https://app.local.skydrop.dev'));
  console.log(chalk.blue('  • Admin:   https://admin.local.skydrop.dev'));
  console.log(chalk.blue('  • Traefik: https://traefik.local.skydrop.dev'));

  console.log(chalk.yellow('\n🔧 Next steps:'));
  console.log(chalk.gray('  • Check status: skydrop status'));
  console.log(chalk.gray('  • View logs:    skydrop logs'));
  console.log(chalk.gray('  • Get token:    skydrop token'));

  console.log(chalk.green('\n✨ Happy coding!\n'));
}

async function watchForChanges(): Promise<void> {
  console.log(chalk.blue.bold('👀 Watching for changes...\n'));
  console.log(chalk.yellow('Press Ctrl+C to stop watching\n'));

  // Simple file watching - could be enhanced with proper file watchers
  const watchInterval = 5000; // 5 seconds
  let lastCheck = Date.now();

  // eslint-disable-next-line no-constant-condition
  while (true) {
    await new Promise(resolve => setTimeout(resolve, watchInterval));

    // Check if files have changed (simplified)
    try {
      const { stdout } = await execa(
        'find',
        [
          'src',
          'infrastructure/local',
          '-newer',
          `/tmp/skydrop-lastcheck-${lastCheck}`,
          '-type',
          'f',
        ],
        { stdio: 'pipe' }
      );

      if (stdout.trim()) {
        console.log(chalk.cyan('📁 Changes detected, redeploying...'));
        await deployToCluster(ora(), { force: false });
        lastCheck = Date.now();
      }
    } catch {
      // Continue watching
    }
  }
}
