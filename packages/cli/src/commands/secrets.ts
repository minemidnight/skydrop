import { existsSync, writeFileSync } from 'fs';

import { createSecretManager, type SecretValue } from '@skydrop/secrets';
import chalk from 'chalk';
import { Command } from 'commander';

export function createSecretsCommand(): Command {
  const command = new Command('secrets');
  command.description('Manage secrets using 1Password');

  // Validate 1Password setup
  command
    .command('validate')
    .description('Validate 1Password CLI setup and authentication')
    .action(async () => {
      try {
        const secretManager = createSecretManager({ debug: true });
        await secretManager.validateSetup();
        console.log(chalk.green('✅ 1Password CLI setup is valid'));
      } catch (error: unknown) {
        console.error(
          chalk.red('❌ 1Password CLI setup failed:'),
          (error as Error).message
        );
        console.log(chalk.yellow('\nSetup instructions:'));
        console.log(
          '1. Install 1Password CLI: https://developer.1password.com/docs/cli/get-started/'
        );
        console.log('2. Sign in: op signin');
        console.log('3. Create vault: op vault create skydrop');
        process.exit(1);
      }
    });

  // Generate environment file
  command
    .command('env')
    .description('Generate environment file from 1Password secrets')
    .option(
      '-e, --environment <env>',
      'Environment (development, staging, production)',
      'development'
    )
    .option('-o, --output <file>', 'Output file path', '.env')
    .option('--force', 'Overwrite existing file')
    .action(async options => {
      try {
        if (existsSync(options.output) && !options.force) {
          console.error(
            chalk.red(
              `❌ File ${options.output} already exists. Use --force to overwrite.`
            )
          );
          process.exit(1);
        }

        const secretManager = createSecretManager({
          config: { environment: options.environment },
          debug: true,
        });

        console.log(
          chalk.blue(
            `🔍 Fetching secrets for environment: ${options.environment}`
          )
        );

        const envContent = await secretManager.generateEnvFile({
          environment: options.environment,
          type: 'env',
        });

        writeFileSync(options.output, envContent);
        console.log(
          chalk.green(`✅ Environment file generated: ${options.output}`)
        );
        console.log(
          chalk.yellow('⚠️  Remember to add this file to .gitignore')
        );
      } catch (error: unknown) {
        console.error(
          chalk.red('❌ Failed to generate environment file:'),
          (error as Error).message
        );
        process.exit(1);
      }
    });

  // Get a specific secret
  command
    .command('get <name>')
    .description('Get a specific secret by name')
    .option('-v, --vault <vault>', 'Vault name', 'skydrop')
    .option('--show', 'Show the secret value (use with caution)')
    .action(async (name, options) => {
      try {
        const secretManager = createSecretManager({
          config: { vault: options.vault },
          debug: true,
        });

        const secret = await secretManager.getSecret(name);

        console.log(chalk.green(`✅ Secret found: ${secret.title}`));
        console.log(`Vault: ${secret.vault}`);
        console.log(`ID: ${secret.id}`);

        if (options.show) {
          console.log(chalk.yellow('⚠️  Secret value:'), secret.value);
        } else {
          console.log(chalk.gray('Value: [hidden] (use --show to display)'));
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
    .option('-t, --tags <tags>', 'Tags in format key=value,key2=value2')
    .option('-v, --vault <vault>', 'Vault name', 'skydrop')
    .action(async options => {
      try {
        const secretManager = createSecretManager({
          config: { vault: options.vault },
          debug: true,
        });

        let secrets;
        if (options.tags) {
          const tags: Record<string, string> = {};
          options.tags.split(',').forEach((tag: string) => {
            const [key, value] = tag.split('=');
            if (key && value) {
              tags[key.trim()] = value.trim();
            }
          });
          secrets = await secretManager.getSecretsByTags(tags);
        } else {
          console.error(chalk.red('❌ Please specify tags with -t option'));
          process.exit(1);
        }

        console.log(chalk.green(`✅ Found ${secrets.length} secrets:`));
        secrets.forEach((secret: SecretValue) => {
          console.log(`- ${secret.title} (${secret.id})`);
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
    .description('Clear the secrets cache')
    .action(() => {
      const secretManager = createSecretManager({ debug: true });
      secretManager.clearCache();
      console.log(chalk.green('✅ Secrets cache cleared'));
    });

  return command;
}
