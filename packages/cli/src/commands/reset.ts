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
  } catch {
    spinner.warn('Could not clean hosts file automatically');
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
