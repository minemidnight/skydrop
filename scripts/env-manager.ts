#!/usr/bin/env tsx

/**
 * Environment Manager for SkyDrop
 * Generates .env files from 1Password vault items using @skydrop/secrets
 *
 * Usage:
 *   pnpm env:generate dev     # Generate .env for development
 *   pnpm env:generate prod    # Generate production env vars
 *   pnpm env:copy prod        # Copy to clipboard for Vercel
 */

import { execSync } from 'child_process';
import { writeFileSync, readFileSync } from 'fs';
import { join } from 'path';
import { createSecretManager } from '@skydrop/secrets';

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
  private secretManager = createSecretManager({
    vault: this.vault,
    cache: { enabled: true, ttl: 300 },
  });

  async getSecretValue(tag: string, field: string): Promise<string | null> {
    try {
      // The secret manager expects tags as a Record, but 1Password CLI just uses the tag value
      // Let's use the direct approach for now since the tag structure is simpler
      return await this.getSecretFieldDirect(tag, field);
    } catch (error) {
      console.warn(
        `Failed to get secret for tag: ${tag}, field: ${field}`,
        error
      );
      return null;
    }
  }

  private async getSecretFieldDirect(
    tag: string,
    field: string
  ): Promise<string | null> {
    try {
      // Fallback to direct 1Password CLI for complex field extraction
      const listCommand = `op item list --vault="${this.vault}" --tags="${tag}" --format=json`;
      const listResult = execSync(listCommand, {
        encoding: 'utf8',
        stdio: 'pipe',
      });
      const items = JSON.parse(listResult);

      if (items.length === 0) {
        return null;
      }

      // Get the field from the first matching item
      const itemId = items[0].id;
      const getCommand = `op item get "${itemId}" --vault="${this.vault}" --fields="label=${field}" --format=json`;
      const getResult = execSync(getCommand, {
        encoding: 'utf8',
        stdio: 'pipe',
      });
      const fieldData = JSON.parse(getResult);

      return fieldData?.value || null;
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
      `🔐 Fetching ${environment} secrets using unified secret manager...`
    );

    // Validate secret manager setup
    try {
      await this.secretManager.validateSetup();
      console.log('✅ Secret manager setup validated');
    } catch (error) {
      console.warn(
        '⚠️  Secret manager validation failed, falling back to direct CLI'
      );
    }

    // Fetch all secrets in parallel
    const entries = Object.entries(config);
    const promises = entries.map(async ([envKey, { tag, field, required }]) => {
      const value = await this.getSecretValue(tag, field);
      return { envKey, tag, field, required, value };
    });

    const results = await Promise.all(promises);

    const envLines: string[] = [
      `# SkyDrop Environment Variables - ${environment.toUpperCase()}`,
      `# Generated on ${new Date().toISOString()}`,
      `# Vault: ${this.vault}`,
      '',
    ];

    const missing: string[] = [];
    let found = 0;

    for (const { envKey, tag, field, required, value } of results) {
      if (value) {
        envLines.push(`${envKey}="${value}"`);
        found++;
      } else {
        envLines.push(`# ${envKey}= # Missing: ${tag} → ${field}`);
        if (required) {
          missing.push(`${envKey} (${tag} → ${field})`);
        }
      }
    }

    console.log(`✓ Found ${found}/${entries.length} variables`);

    if (missing.length > 0) {
      console.log(`❌ Missing ${missing.length} required variables:`);
      missing.forEach(item => console.log(`  - ${item}`));
    }

    return envLines.join('\n');
  }

  async writeEnvFile(environment: string): Promise<void> {
    const envContent = await this.generateEnv(environment);
    const filename = environment === 'dev' ? '.env' : `.env.${environment}`;

    writeFileSync(filename, envContent);
    console.log(`✅ Generated ${filename}`);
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
      console.log('📋 Copied to clipboard (ready for Vercel)');
    } catch {
      console.log("📋 Copy to clipboard failed. Here's the content:");
      console.log('\n' + vercelFormat);
    }
  }
}

// CLI Interface
async function main() {
  const [command, environment] = process.argv.slice(2);

  if (!command || !environment) {
    console.log('SkyDrop Environment Manager\n');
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
        console.log(`Unknown command: ${command}`);
        process.exit(1);
    }
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
