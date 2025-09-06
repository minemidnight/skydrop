import { Command } from 'commander';
import { execa } from 'execa';
import ora from 'ora';

import logger from '../lib/logger.js';

interface TokenOptions {
  copy?: boolean;
  ttl?: string;
}

async function checkCluster(spinner: ReturnType<typeof ora>): Promise<void> {
  spinner.start('Checking cluster access...');

  try {
    await execa('kubectl', ['cluster-info'], { stdio: 'pipe' });
    spinner.succeed('Cluster is accessible');
  } catch {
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
        options.ttl ?? '24h',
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

  logger.info('📋 Token Information:\n');
  logger.info(`Preview: ${truncatedToken}`);
  logger.info(`Length:  ${token.length} characters`);
  logger.info(`TTL:     ${options.ttl ?? '24h'}`);

  logger.info('\n🔐 Full Token:\n');
  logger.info(token);

  logger.info('\n💡 Usage Instructions:\n');
  logger.info('1. Install Headlamp locally:');
  logger.info('   • macOS: brew install --cask headlamp');
  logger.info('   • Download: https://headlamp.dev/');

  logger.info('\n2. Launch Headlamp and choose "Cluster"');
  logger.info('\n3. Enter cluster details:');
  logger.info('   • Name: SkyDrop Local');
  logger.info('   • Server: https://localhost:6443');
  logger.info('   • Token: (paste the token above)');
  logger.info('   • Skip TLS verification: Yes (for local)');

  logger.info("\n✅ You'll have full cluster access in Headlamp!\n");

  logger.warn('⚠️  Security Note:');
  logger.warn('This token has cluster-admin privileges. Keep it secure!');
  logger.info(
    `Token expires in ${options.ttl ?? '24h'} - regenerate as needed.`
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
  } catch {
    spinner.warn('Could not copy to clipboard');
    logger.warn('\n💡 Please copy the token manually from above\n');
  }
}

export function createTokenCommand(): Command {
  return new Command('token')
    .description('Get service account token for Headlamp cluster access')
    .option('-c, --copy', 'Copy token to clipboard')
    .option('-t, --ttl <duration>', 'Token time-to-live (default: 24h)', '24h')
    .action(async (options: TokenOptions) => {
      const spinner = ora();

      try {
        logger.info('\n🔑 Headlamp Access Token\n');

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
      } catch {
        spinner.fail();
        logger.error('\n❌ Failed to get token');
        logger.info('\n🔧 Troubleshooting:');
        logger.info('  • Ensure cluster is running: skydrop status');
        logger.info('  • Check cluster access: kubectl get nodes');
        process.exit(1);
      }
    });
}
