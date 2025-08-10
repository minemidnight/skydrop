import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { execa } from 'execa';

interface TokenOptions {
  copy?: boolean;
  ttl?: string;
}

export function tokenCommand(program: Command) {
  program
    .command('token')
    .alias('get-token')
    .description('🔑 Get Headlamp access token')
    .option('-c, --copy', 'Copy token to clipboard')
    .option('--ttl <duration>', 'Token time-to-live (default: 24h)', '24h')
    .action(async (options: TokenOptions) => {
      const spinner = ora();

      try {
        console.log(chalk.blue.bold('\n🔑 Headlamp Access Token\n'));

        // Check if cluster is running
        await checkCluster(spinner);

        // Get or create service account and token
        const token = await getAccessToken(spinner, options);

        // Display token information
        displayTokenInfo(token, options);

        // Copy to clipboard if requested
        if (options.copy) {
          await copyToClipboard(token, spinner);
        }
      } catch (error) {
        spinner.fail();
        console.error(
          chalk.red.bold('\n❌ Failed to get token:'),
          (error as Error).message
        );

        console.log(chalk.yellow('\n🔧 Troubleshooting:'));
        console.log(
          chalk.gray('  • Ensure cluster is running: skydrop status')
        );
        console.log(chalk.gray('  • Check cluster access: kubectl get nodes'));

        process.exit(1);
      }
    });
}

async function checkCluster(spinner: ReturnType<typeof ora>): Promise<void> {
  spinner.start('Checking cluster access...');

  try {
    await execa('kubectl', ['cluster-info'], { stdio: 'pipe' });
    spinner.succeed('Cluster is accessible');
  } catch (error) {
    spinner.fail('Cluster is not accessible');
    throw new Error(
      'Cluster is not running or not accessible. Run "skydrop setup" first.'
    );
  }
}

async function getAccessToken(
  spinner: ReturnType<typeof ora>,
  options: TokenOptions
): Promise<string> {
  const serviceAccountName = 'headlamp-admin';
  const namespace = 'kube-system';
  // const secretName = `${serviceAccountName}-token`; // TODO: Remove if not needed

  spinner.start('Creating service account...');

  try {
    // Create service account if it doesn't exist
    try {
      await execa(
        'kubectl',
        ['get', 'serviceaccount', serviceAccountName, '-n', namespace],
        { stdio: 'pipe' }
      );

      spinner.text = 'Service account already exists';
    } catch {
      // Create service account
      await execa(
        'kubectl',
        ['create', 'serviceaccount', serviceAccountName, '-n', namespace],
        { stdio: 'pipe' }
      );
    }

    spinner.succeed('Service account ready');
  } catch (error) {
    spinner.fail('Failed to create service account');
    throw error;
  }

  spinner.start('Creating cluster role binding...');

  try {
    // Create cluster role binding if it doesn't exist
    try {
      await execa(
        'kubectl',
        ['get', 'clusterrolebinding', `${serviceAccountName}-binding`],
        { stdio: 'pipe' }
      );

      spinner.text = 'Cluster role binding already exists';
    } catch {
      // Create cluster role binding
      await execa(
        'kubectl',
        [
          'create',
          'clusterrolebinding',
          `${serviceAccountName}-binding`,
          '--clusterrole=cluster-admin',
          `--serviceaccount=${namespace}:${serviceAccountName}`,
        ],
        { stdio: 'pipe' }
      );
    }

    spinner.succeed('Cluster role binding ready');
  } catch (error) {
    spinner.fail('Failed to create cluster role binding');
    throw error;
  }

  spinner.start('Getting access token...');

  try {
    // Create a token for the service account
    const { stdout } = await execa(
      'kubectl',
      [
        'create',
        'token',
        serviceAccountName,
        '-n',
        namespace,
        '--duration',
        options.ttl || '24h',
      ],
      { stdio: 'pipe' }
    );

    const token = stdout.trim();

    if (!token) {
      throw new Error('Empty token received');
    }

    spinner.succeed('Access token generated');
    return token;
  } catch (error) {
    spinner.fail('Failed to get access token');
    throw error;
  }
}

function displayTokenInfo(token: string, options: TokenOptions): void {
  const truncatedToken = `${token.substring(0, 20)}...${token.substring(token.length - 20)}`;

  console.log(chalk.cyan('📋 Token Information:\n'));
  console.log(chalk.gray(`Preview: ${truncatedToken}`));
  console.log(chalk.gray(`Length:  ${token.length} characters`));
  console.log(chalk.gray(`TTL:     ${options.ttl || '24h'}`));

  console.log(chalk.yellow('\n🔐 Full Token:\n'));
  console.log(chalk.green(token));

  console.log(chalk.cyan('\n💡 Usage Instructions:\n'));
  console.log('1. Install Headlamp locally:');
  console.log(chalk.gray('   • macOS: brew install --cask headlamp'));
  console.log(chalk.gray('   • Download: https://headlamp.dev/'));

  console.log('\n2. Launch Headlamp and choose "Cluster"');
  console.log('\n3. Enter cluster details:');
  console.log(chalk.gray('   • Name: SkyDrop Local'));
  console.log(chalk.gray('   • Server: https://localhost:6443'));
  console.log(chalk.gray('   • Token: (paste the token above)'));
  console.log(chalk.gray('   • Skip TLS verification: Yes (for local)'));

  console.log(
    chalk.green("\n✅ You'll have full cluster access in Headlamp!\n")
  );

  console.log(chalk.yellow('⚠️  Security Note:'));
  console.log(
    chalk.gray('This token has cluster-admin privileges. Keep it secure!')
  );
  console.log(
    chalk.gray(
      'Token expires in ' + (options.ttl || '24h') + ' - regenerate as needed.'
    )
  );
}

async function copyToClipboard(
  token: string,
  spinner: ReturnType<typeof ora>
): Promise<void> {
  spinner.start('Copying to clipboard...');

  try {
    // Try different clipboard commands based on platform
    if (process.platform === 'darwin') {
      await execa('pbcopy', [], { input: token, stdio: 'pipe' });
    } else if (process.platform === 'linux') {
      try {
        await execa('xclip', ['-selection', 'clipboard'], {
          input: token,
          stdio: 'pipe',
        });
      } catch {
        await execa('xsel', ['--clipboard', '--input'], {
          input: token,
          stdio: 'pipe',
        });
      }
    } else if (process.platform === 'win32') {
      await execa('clip', [], { input: token, stdio: 'pipe' });
    } else {
      throw new Error('Clipboard not supported on this platform');
    }

    spinner.succeed('Token copied to clipboard');
  } catch (error) {
    spinner.warn('Could not copy to clipboard');
    console.log(
      chalk.yellow('\n💡 Please copy the token manually from above\n')
    );
  }
}
