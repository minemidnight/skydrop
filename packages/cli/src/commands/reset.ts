import { unlink, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { HOSTS_MARKER, stripSkyDropHostsEntries } from '@skydrop/shared';
import chalk from 'chalk';
import { Command } from 'commander';
import { execa } from 'execa';
import inquirer from 'inquirer';
import ora from 'ora';


interface ResetOptions {
  confirm?: boolean;
  data?: boolean;
  hosts?: boolean;
  certs?: boolean;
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
    process.exit(0);
  }

  // Multiple confirmations for safety
  const answers: {
    understand: boolean;
    confirmData?: boolean;
    typeConfirm: string;
  } = {
    understand: false,
    typeConfirm: '',
  };

  // First confirmation
  const { understand } = await inquirer.prompt({
    type: 'confirm',
    name: 'understand',
    message: 'Do you understand this is a DESTRUCTIVE operation?',
    default: false,
  });
  answers.understand = understand;

  // Additional confirmation for data destruction
  if (options.data) {
    const { confirmData } = await inquirer.prompt({
      type: 'confirm',
      name: 'confirmData',
      message: chalk.red.bold(
        'Are you ABSOLUTELY SURE you want to delete ALL data?'
      ),
      default: false,
    });
    answers.confirmData = confirmData;
  }

  // Final confirmation
  const { typeConfirm } = await inquirer.prompt({
    type: 'input',
    name: 'typeConfirm',
    message: `Type "${chalk.red('DESTROY')}" to confirm:`,
    default: '',
  });
  answers.typeConfirm = typeConfirm;

  if (
    !answers.understand ||
    (options.data && !answers.confirmData) ||
    answers.typeConfirm !== 'DESTROY'
  ) {
    throw new Error('Reset cancelled by user');
  }

  // Final warning with countdown
  for (let i = 5; i > 0; i--) {
    process.stdout.write(chalk.red.bold(`\r   ${i}... `));
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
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
  } catch {
    spinner.warn('Some Docker resources may remain');
  }
}

async function resetHosts(spinner: ReturnType<typeof ora>): Promise<void> {
  spinner.start('Cleaning hosts file...');

  try {
    const hostsFile =
      process.platform === 'win32'
        ? 'C:\\Windows\\System32\\drivers\\etc\\hosts'
        : '/etc/hosts';

    const hostsContent = await readFile(hostsFile, 'utf8');

    if (!hostsContent.includes(HOSTS_MARKER)) {
      spinner.info('No SkyDrop entries found in hosts file');
      spinner.succeed('Hosts file cleaned');
      return;
    }

    const cleanedHosts = stripSkyDropHostsEntries(hostsContent);

    if (cleanedHosts === hostsContent) {
      spinner.info('No SkyDrop entries found in hosts file');
      spinner.succeed('Hosts file cleaned');
      return;
    }

    try {
      await writeFile(hostsFile, cleanedHosts, { encoding: 'utf8' });
    } catch (error) {
      if (
        process.platform !== 'win32' &&
        (error as NodeJS.ErrnoException).code === 'EACCES'
      ) {
        spinner.info('Try re-running the reset command with sudo to modify /etc/hosts');
      }

      throw error;
    }

    spinner.succeed('Hosts file cleaned');
  } catch (error) {
    spinner.warn('Could not clean hosts file automatically');

    if (
      process.platform === 'win32' &&
      (error as NodeJS.ErrnoException).code === 'EACCES'
    ) {
      spinner.info('Run the terminal as Administrator to modify the hosts file.');
    }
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
        await unlink(resolve(process.cwd(), file));
      } catch {
        // File may not exist
      }
    }

    spinner.succeed('SSL certificates removed');
  } catch {
    spinner.warn('Some certificates may remain');
  }
}

async function resetData(spinner: ReturnType<typeof ora>): Promise<void> {
  spinner.start('Removing persistent data...');

  try {
    // This is handled by the cluster deletion with --all flag
    // Additional cleanup if needed

    spinner.succeed('Persistent data removed');
  } catch {
    spinner.warn('Some data may remain');
  }
}

function displayResetSuccess(): void {
  // Pure function for displaying success message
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
          process.exit(0);
        }

        process.exit(1);
      }
    });
}
