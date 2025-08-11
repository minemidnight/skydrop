import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { execa } from 'execa';
// import inquirer from 'inquirer'; // TODO: Remove if not needed

export function clusterCommand(program: Command) {
  const cluster = program
    .command('cluster')
    .description('🏗️  Cluster management commands');

  cluster
    .command('start')
    .description('Start the k3d cluster')
    .action(startCluster);

  cluster
    .command('stop')
    .description('Stop the k3d cluster')
    .action(stopCluster);

  cluster
    .command('restart')
    .description('Restart the k3d cluster')
    .action(restartCluster);

  cluster
    .command('info')
    .description('Show cluster information')
    .action(clusterInfo);
}

async function startCluster(): Promise<void> {
  const spinner = ora();

  try {
    console.log(chalk.blue.bold('\n🚀 Starting k3d Cluster\n'));

    // Check if cluster exists
    spinner.start('Checking cluster status...');

    let clusterExists = false;
    try {
      await execa('k3d', ['cluster', 'get', 'skydrop'], { stdio: 'pipe' });
      clusterExists = true;
    } catch {
      // Cluster doesn't exist
    }

    if (!clusterExists) {
      spinner.text = 'Creating new cluster...';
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
    } else {
      spinner.text = 'Starting existing cluster...';
      await execa('k3d', ['cluster', 'start', 'skydrop'], { stdio: 'pipe' });
    }

    // Wait for cluster to be ready
    spinner.text = 'Waiting for cluster to be ready...';
    await waitForClusterReady();

    spinner.succeed('Cluster is running and ready');

    console.log(chalk.green('\n✅ Cluster Status:'));
    await showClusterInfo();
  } catch (error) {
    spinner.fail('Failed to start cluster');
    console.error(chalk.red('Error:'), (error as Error).message);
    process.exit(1);
  }
}

async function stopCluster(): Promise<void> {
  const spinner = ora();

  try {
    console.log(chalk.blue.bold('\n⏹️  Stopping k3d Cluster\n'));

    spinner.start('Stopping cluster...');

    try {
      await execa('k3d', ['cluster', 'stop', 'skydrop'], { stdio: 'pipe' });
      spinner.succeed('Cluster stopped');
    } catch {
      spinner.info('Cluster was not running');
    }
  } catch (error) {
    spinner.fail('Failed to stop cluster');
    console.error(chalk.red('Error:'), (error as Error).message);
    process.exit(1);
  }
}

async function restartCluster(): Promise<void> {
  console.log(chalk.blue.bold('\n🔄 Restarting k3d Cluster\n'));

  await stopCluster();
  await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
  await startCluster();
}

async function clusterInfo(): Promise<void> {
  try {
    console.log(chalk.blue.bold('\n📊 Cluster Information\n'));

    await showClusterInfo();
  } catch (error) {
    console.error(
      chalk.red('❌ Failed to get cluster info:'),
      (error as Error).message
    );
    console.log(
      chalk.yellow('💡 Make sure cluster is running: skydrop cluster start')
    );
  }
}

async function waitForClusterReady(): Promise<void> {
  const maxAttempts = 30;
  let attempts = 0;

  while (attempts < maxAttempts) {
    try {
      const { stdout } = await execa(
        'kubectl',
        ['get', 'nodes', '--no-headers'],
        { stdio: 'pipe' }
      );

      const nodes = stdout.trim().split('\\n');
      const readyNodes = nodes.filter(node => node.includes(' Ready '));

      if (readyNodes.length === nodes.length && nodes.length > 0) {
        return;
      }
    } catch {
      // Continue waiting
    }

    attempts++;
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  throw new Error('Cluster failed to become ready within timeout');
}

async function showClusterInfo(): Promise<void> {
  try {
    // Cluster basic info
    const { stdout: clusterList } = await execa(
      'k3d',
      ['cluster', 'list', 'skydrop'],
      { stdio: 'pipe' }
    );

    console.log(chalk.cyan('🏗️  Cluster Overview:'));
    console.log(clusterList);

    // Node status
    const { stdout: nodes } = await execa(
      'kubectl',
      ['get', 'nodes', '-o', 'wide'],
      { stdio: 'pipe' }
    );

    console.log(chalk.cyan('\\n🖥️  Node Status:'));
    console.log(nodes);

    // Namespace info
    try {
      const { stdout: namespaces } = await execa(
        'kubectl',
        ['get', 'namespaces'],
        { stdio: 'pipe' }
      );

      console.log(chalk.cyan('\\n📦 Namespaces:'));
      console.log(namespaces);
    } catch {
      // Non-critical
    }

    // Show access URLs
    console.log(chalk.cyan('\\n🌐 Access URLs:'));
    console.log(chalk.blue('  • App:     https://app.local.skydrop.zone'));
    console.log(chalk.blue('  • Admin:   https://admin.local.skydrop.zone'));
    console.log(chalk.blue('  • Traefik: https://traefik.local.skydrop.zone'));

    console.log(chalk.yellow('\\n💡 Management:'));
    console.log(chalk.gray('  • Status:  skydrop status'));
    console.log(chalk.gray('  • Logs:    skydrop logs'));
    console.log(chalk.gray('  • Token:   skydrop token'));
    console.log();
  } catch (error) {
    throw new Error(
      `Could not get cluster information: ${(error as Error).message}`
    );
  }
}
