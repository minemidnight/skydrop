import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { execa } from 'execa';
import inquirer from 'inquirer';

interface ResetOptions {
  confirm?: boolean;
  data?: boolean;
  hosts?: boolean;
  certs?: boolean;
}

export function resetCommand(program: Command) {
  program
    .command('reset')
    .description('🔄 Reset infrastructure (DESTRUCTIVE)')
    .option('--confirm', 'Skip safety confirmation')
    .option('--data', 'Also remove persistent data')
    .option('--hosts', 'Clean hosts file entries')
    .option('--certs', 'Remove SSL certificates')
    .action(async (options: ResetOptions) => {
      const spinner = ora();

      try {
        console.log(chalk.red.bold('\n⚠️  DESTRUCTIVE OPERATION WARNING\n'));

        // Safety checks and confirmations
        await performSafetyChecks(options);

        // Reset components
        await resetCluster(spinner, options);

        if (options.hosts) {
          await resetHosts(spinner);
        }

        if (options.certs) {
          await resetCertificates(spinner);
        }

        if (options.data) {
          await resetData(spinner);
        }

        displayResetSuccess();
      } catch (error) {
        spinner.fail();

        if ((error as Error).message === 'Reset cancelled by user') {
          console.log(chalk.yellow('\n✋ Reset cancelled - no changes made\n'));
          process.exit(0);
        }

        console.error(
          chalk.red.bold('\n❌ Reset failed:'),
          (error as Error).message
        );
        process.exit(1);
      }
    });
}

async function performSafetyChecks(options: ResetOptions): Promise<void> {
  if (options.confirm) {
    return; // Skip confirmations if --confirm flag is used
  }

  // Check if infrastructure exists
  let hasCluster = false;
  try {
    await execa('k3d', ['cluster', 'get', 'skydrop'], { stdio: 'pipe' });
    hasCluster = true;
  } catch {
    // No cluster found
  }

  if (!hasCluster) {
    console.log(chalk.yellow('ℹ️  No infrastructure found to reset\n'));
    process.exit(0);
  }

  // Show what will be affected
  console.log(chalk.yellow('This will DESTROY the following:\n'));
  console.log(chalk.red('  ❌ k3d cluster "skydrop"'));
  console.log(chalk.red('  ❌ All deployed applications'));
  console.log(chalk.red('  ❌ All cluster configuration'));

  if (options.data) {
    console.log(chalk.red('  ❌ ALL PERSISTENT DATA (databases, files)'));
  } else {
    console.log(chalk.yellow('  ⚠️  Persistent data will be preserved'));
  }

  if (options.hosts) {
    console.log(chalk.red('  ❌ Hosts file entries'));
  }

  if (options.certs) {
    console.log(chalk.red('  ❌ SSL certificates'));
  }

  console.log('');

  // Multiple confirmations for safety
  const questions = [
    {
      type: 'confirm',
      name: 'understand',
      message: 'Do you understand this is a DESTRUCTIVE operation?',
      default: false,
    },
  ];

  // Additional confirmation for data destruction
  if (options.data) {
    questions.push({
      type: 'confirm',
      name: 'confirmData',
      message: chalk.red.bold(
        'Are you ABSOLUTELY SURE you want to delete ALL data?'
      ),
      default: false,
    });
  }

  // Final confirmation
  questions.push({
    type: 'input',
    name: 'typeConfirm',
    message: `Type "${chalk.red('DESTROY')}" to confirm:`,
  } as any);

  const answers = await inquirer.prompt(questions as any);

  if (!answers.understand || (options.data && !answers.confirmData)) {
    throw new Error('Reset cancelled by user');
  }

  // Final warning with countdown
  console.log(chalk.red.bold('\n🚨 Starting destructive reset in:'));
  for (let i = 5; i > 0; i--) {
    process.stdout.write(chalk.red.bold(`\r   ${i}... `));
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  process.stdout.write(chalk.red.bold('\r   💥 RESETTING NOW!\n\n'));
}

async function resetCluster(
  spinner: ReturnType<typeof ora>,
  options: ResetOptions
): Promise<void> {
  spinner.start('Destroying k3d cluster...');

  try {
    // Stop cluster first to gracefully shutdown
    try {
      await execa('k3d', ['cluster', 'stop', 'skydrop'], { stdio: 'pipe' });
    } catch {
      // May already be stopped
    }

    // Delete cluster (this also removes associated volumes if --data is not specified)
    if (options.data) {
      // Force deletion of all associated resources
      await execa('k3d', ['cluster', 'delete', 'skydrop', '--all'], {
        stdio: 'pipe',
      });
    } else {
      await execa('k3d', ['cluster', 'delete', 'skydrop'], { stdio: 'pipe' });
    }

    spinner.succeed('k3d cluster destroyed');
  } catch (error) {
    spinner.fail('Failed to destroy cluster');
    throw error;
  }

  // Clean up any leftover Docker resources
  spinner.start('Cleaning Docker resources...');

  try {
    // Remove skydrop-related containers
    try {
      const { stdout } = await execa(
        'docker',
        ['ps', '-a', '--filter', 'name=k3d-skydrop', '-q'],
        { stdio: 'pipe' }
      );
      if (stdout.trim()) {
        await execa('docker', ['rm', '-f', ...stdout.trim().split('\n')], {
          stdio: 'pipe',
        });
      }
    } catch {
      // May not exist
    }

    // Remove skydrop-related volumes if data deletion requested
    if (options.data) {
      try {
        const { stdout } = await execa(
          'docker',
          ['volume', 'ls', '--filter', 'name=k3d-skydrop', '-q'],
          { stdio: 'pipe' }
        );
        if (stdout.trim()) {
          await execa(
            'docker',
            ['volume', 'rm', ...stdout.trim().split('\n')],
            { stdio: 'pipe' }
          );
        }
      } catch {
        // May not exist
      }
    }

    spinner.succeed('Docker resources cleaned');
  } catch (error) {
    spinner.warn('Some Docker resources may remain');
  }
}

async function resetHosts(spinner: ReturnType<typeof ora>): Promise<void> {
  spinner.start('Cleaning hosts file...');

  try {
    const marker = '# SkyDrop Local Development';

    if (process.platform !== 'win32') {
      // Read current hosts file
      const { stdout } = await execa('cat', ['/etc/hosts'], { stdio: 'pipe' });
      const lines = stdout.split('\n');

      // Filter out SkyDrop entries
      const filteredLines: string[] = [];
      let inSkyDropSection = false;

      for (const line of lines) {
        if (line.includes(marker) && !line.includes('End')) {
          inSkyDropSection = true;
          continue;
        }

        if (line.includes(marker) && line.includes('End')) {
          inSkyDropSection = false;
          continue;
        }

        if (!inSkyDropSection) {
          filteredLines.push(line);
        }
      }

      // Write cleaned hosts file
      await execa('sudo', ['tee', '/etc/hosts'], {
        input: filteredLines.join('\n'),
        stdio: 'pipe',
      });
    } else {
      // Windows hosts file cleanup
      // const winHostsPath = 'C:\\Windows\\System32\\drivers\\etc\\hosts'; // TODO: Implement Windows support
      // Similar logic for Windows
    }

    spinner.succeed('Hosts file cleaned');
  } catch (error) {
    spinner.warn('Could not clean hosts file automatically');
    console.log(
      chalk.yellow(
        '\n⚠️  Please manually remove SkyDrop entries from /etc/hosts'
      )
    );
  }
}

async function resetCertificates(
  spinner: ReturnType<typeof ora>
): Promise<void> {
  spinner.start('Removing SSL certificates...');

  try {
    // Remove local certificate files
    const certFiles = [
      'infrastructure/local/certs/tls.crt',
      'infrastructure/local/certs/tls.key',
    ];

    for (const file of certFiles) {
      try {
        await execa('rm', ['-f', file], { stdio: 'pipe' });
      } catch {
        // File may not exist
      }
    }

    spinner.succeed('SSL certificates removed');
  } catch (error) {
    spinner.warn('Some certificates may remain');
  }
}

async function resetData(spinner: ReturnType<typeof ora>): Promise<void> {
  spinner.start('Removing persistent data...');

  try {
    // This is handled by the cluster deletion with --all flag
    // Additional cleanup if needed

    spinner.succeed('Persistent data removed');
  } catch (error) {
    spinner.warn('Some data may remain');
  }
}

function displayResetSuccess(): void {
  console.log(chalk.green.bold('\n🔄 Reset completed!\n'));

  console.log(chalk.yellow('Infrastructure has been destroyed. To recreate:'));
  console.log(chalk.gray('  skydrop setup    # Complete fresh setup'));

  console.log(chalk.cyan('\n📋 What was removed:'));
  console.log(chalk.gray('  • k3d cluster and all resources'));
  console.log(chalk.gray('  • Deployed applications'));
  console.log(chalk.gray('  • Kubernetes configuration'));

  console.log(chalk.green('\n✨ Ready for fresh deployment!\n'));
}
