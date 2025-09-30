import { createSecretManager, type SecretValue } from '@skydrop/secrets';
import chalk from 'chalk';
import { Command } from 'commander';

import {
  SecretsValidationError,
  validateSecretsManifests,
} from '../lib/secret-validation.js';

export function createSecretsCommand(): Command {
  const command = new Command('secrets');
  command.description('Manage secrets using 1Password');

  // Validate 1Password setup
  command
    .command('validate')
    .description('Validate 1Password SDK setup and authentication')
    .action(async () => {
      try {
        console.log(chalk.blue('🔍 Validating 1Password SDK setup...'));
        const secretManager = createSecretManager({ debug: true });
        await secretManager.validateSetup();
        console.log(
          chalk.green('✅ 1Password SDK setup is valid and authenticated.')
        );
      } catch (error: unknown) {
        console.error(
          chalk.red('❌ 1Password SDK setup failed:'),
          (error as Error).message
        );
        console.log(chalk.yellow('\nSetup instructions:'));
        console.log(
          '1. Ensure you have a 1Password account and have created a Service Account.'
        );
        console.log(
          '2. Set the OP_SERVICE_ACCOUNT_TOKEN environment variable.'
        );
        console.log(
          '   - For local dev, you can add it to the root .env file.'
        );
        console.log(
          '   - Reference: https://developer.1password.com/docs/service-accounts'
        );
        process.exit(1);
      }
    });

  // Get a specific secret
  command
    .command('get <title>')
    .description('Get a specific secret by its title')
    .option('-v, --vault <vault>', 'Vault name (defaults to config)')
    .option('--show', 'Show the secret value (use with caution)')
    .action(async (title, options) => {
      try {
        const secretManager = createSecretManager({
          config: { vault: options.vault },
          debug: true,
        });

        const secret = await secretManager.getSecret({
          title,
          vault: options.vault,
        });

        console.log(chalk.green(`✅ Secret found: ${secret.title}`));
        console.log(`   Vault: ${secret.vault}`);
        console.log(`   ID: ${secret.id}`);

        if (options.show) {
          console.log(chalk.yellow('   ⚠️  Secret value:'), secret.value);
        } else {
          console.log(chalk.gray('   Value: [hidden] (use --show to display)'));
        }
      } catch (error: unknown) {
        console.error(
          chalk.red('❌ Failed to get secret:'),
          (error as Error).message
        );
        process.exit(1);
      }
    });

  // List secrets by tags
  command
    .command('list')
    .description('List secrets by tags')
    .option('-t, --tags <tags>', 'Tags in format key=value,key2=value2', '')
    .option('-v, --vault <vault>', 'Vault name (defaults to config)')
    .action(async options => {
      if (!options.tags) {
        console.error(chalk.red('❌ Please specify tags with the -t option.'));
        process.exit(1);
      }

      try {
        const secretManager = createSecretManager({
          config: { vault: options.vault },
          debug: true,
        });

        const tags: Record<string, string> = {};
        options.tags.split(',').forEach((tag: string) => {
          const [key, value] = tag.split('=');
          if (key && value) {
            tags[key.trim()] = value.trim();
          }
        });

        const secrets = await secretManager.getSecretsByTags(tags);

        if (secrets.length === 0) {
          console.log(
            chalk.yellow('No secrets found matching the specified tags.')
          );
          return;
        }

        console.log(chalk.green(`✅ Found ${secrets.length} secrets:`));
        secrets.forEach((secret: SecretValue) => {
          console.log(`- ${secret.title} (ID: ${secret.id})`);
        });
      } catch (error: unknown) {
        console.error(
          chalk.red('❌ Failed to list secrets:'),
          (error as Error).message
        );
        process.exit(1);
      }
    });

  // Clear cache
  command
    .command('clear-cache')
    .description('Clear the in-memory secrets cache')
    .action(() => {
      const secretManager = createSecretManager({ debug: true });
      secretManager.clearCache();
      console.log(chalk.green('✅ Secrets cache cleared.'));
    });

  command
    .command('audit-manifests')
    .description('Verify Kubernetes secret manifests are backed by 1Password')
    .option('--repo-root <path>', 'Path to the SkyDrop monorepo root')
    .action((options: { repoRoot?: string }) => {
      try {
        const { repoRoot } = options;
        if (typeof repoRoot === 'string' && repoRoot.trim().length > 0) {
          validateSecretsManifests({ repoRoot });
        } else {
          validateSecretsManifests();
        }
        console.log(
          chalk.green('✅ Secret manifests are correctly sourced from 1Password.')
        );
      } catch (error: unknown) {
        if (error instanceof SecretsValidationError) {
          console.error(chalk.red('❌ Secret manifest audit failed:'));
          error.issues.forEach(issue => {
            console.error(`   • ${issue}`);
          });
        } else {
          console.error(
            chalk.red('❌ Unexpected error while auditing manifests:'),
            (error as Error).message
          );
        }
        process.exit(1);
      }
    });

  return command;
}
