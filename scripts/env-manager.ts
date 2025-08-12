#!/usr/bin/env tsx

/**
 * Environment Manager for SkyDrop
 * Generates .env files from 1Password vault items
 *
 * Usage:
 *   pnpm env:generate dev     # Generate .env for development
 *   pnpm env:generate prod    # Generate production env vars
 *   pnpm env:copy prod        # Copy to clipboard for Vercel
 */

import { execSync } from 'child_process';
import { writeFileSync, readFileSync } from 'fs';
import { join } from 'path';
import chalk from 'chalk';

interface EnvItem {
  tag: string;
  field: string;
  required?: boolean;
}

interface EnvConfig {
  vault: string;
  environments: Record<string, Record<string, EnvItem>>;
}

// Load configuration from JSON file
const configPath = join(__dirname, 'env-config.json');
const ENV_CONFIG: EnvConfig = JSON.parse(readFileSync(configPath, 'utf8'));

class EnvManager {
  private vault = ENV_CONFIG.vault;

  async getSecretValue(tag: string, field: string): Promise<string | null> {
    try {
      const command = `op item get --vault="${this.vault}" --tags="${tag}" --field="${field}"`;
      const result = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
      return result.trim();
    } catch (error) {
      return null;
    }
  }

  async generateEnv(environment: string): Promise<string> {
    const config = ENV_CONFIG.environments[environment];
    if (!config) {
      throw new Error(`Unknown environment: ${environment}`);
    }

    console.log(
      chalk.blue(`🔐 Generating ${environment} environment variables...`)
    );

    const envLines: string[] = [
      `# SkyDrop Environment Variables - ${environment.toUpperCase()}`,
      `# Generated on ${new Date().toISOString()}`,
      `# Vault: ${this.vault}`,
      '',
    ];

    const missing: string[] = [];

    for (const [envKey, { tag, field, required }] of Object.entries(config)) {
      console.log(chalk.gray(`  Fetching ${envKey}...`));

      const value = await this.getSecretValue(tag, field);

      if (value) {
        envLines.push(`${envKey}="${value}"`);
        console.log(chalk.green(`  ✓ ${envKey}`));
      } else {
        envLines.push(`# ${envKey}= # Missing: ${tag}/${field}`);
        if (required) {
          missing.push(`${envKey} (${tag}/${field})`);
        }
        console.log(chalk.yellow(`  ⚠ ${envKey} - not found`));
      }
    }

    if (missing.length > 0) {
      console.log(chalk.red('\n❌ Missing required variables:'));
      missing.forEach(item => console.log(chalk.red(`  - ${item}`)));
      console.log(
        chalk.yellow(
          '\n💡 Add these items to your 1Password vault with the specified tags.'
        )
      );
    }

    return envLines.join('\n');
  }

  async writeEnvFile(environment: string): Promise<void> {
    const envContent = await this.generateEnv(environment);
    const filename = environment === 'dev' ? '.env' : `.env.${environment}`;

    writeFileSync(filename, envContent);
    console.log(chalk.green(`\n✅ Generated ${filename}`));
  }

  async copyToClipboard(environment: string): Promise<void> {
    const envContent = await this.generateEnv(environment);

    // Format for Vercel (key=value pairs)
    const vercelFormat = envContent
      .split('\n')
      .filter(line => line && !line.startsWith('#'))
      .join('\n');

    try {
      execSync(`echo "${vercelFormat}" | pbcopy`, { stdio: 'pipe' });
      console.log(chalk.green('\n📋 Copied to clipboard (ready for Vercel)'));
    } catch {
      console.log(
        chalk.yellow("\n📋 Copy to clipboard failed. Here's the content:")
      );
      console.log(chalk.cyan('\n' + vercelFormat));
    }
  }
}

// CLI Interface
async function main() {
  const [command, environment] = process.argv.slice(2);

  if (!command || !environment) {
    console.log(chalk.blue('SkyDrop Environment Manager\n'));
    console.log('Usage:');
    console.log('  pnpm env:generate dev     # Generate .env for development');
    console.log('  pnpm env:generate prod    # Generate .env.prod');
    console.log(
      '  pnpm env:copy prod        # Copy production vars to clipboard'
    );
    console.log('  pnpm env:copy dev         # Copy dev vars to clipboard');
    process.exit(1);
  }

  const manager = new EnvManager();

  try {
    switch (command) {
      case 'generate':
        await manager.writeEnvFile(environment);
        break;
      case 'copy':
        await manager.copyToClipboard(environment);
        break;
      default:
        console.log(chalk.red(`Unknown command: ${command}`));
        process.exit(1);
    }
  } catch (error) {
    console.error(chalk.red('❌ Error:'), error);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
