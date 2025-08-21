#!/usr/bin/env tsx

/**
 * Environment Manager for SkyDrop
 * Generates .env files from 1Password vault items using @1password/sdk
 * Refactored to use the official SDK instead of execSync for better security and performance
 *
 * Usage:
 *   pnpm env:generate dev     # Generate .env for development
 *   pnpm env:generate prod    # Generate production env vars
 *   pnpm env:copy prod        # Copy to clipboard
 */

import { writeFileSync, readFileSync } from 'fs';
import { join } from 'path';

import { createClient, OnePasswordClient } from '@1password/sdk';

interface EnvItem {
  tag: string;
  field: string;
  required?: boolean;
}

interface EnvConfig {
  vault: string;
  environments: Record<string, Record<string, EnvItem>>;
}

// Basic type for 1Password item from the SDK
interface OpItem {
  id: string;
  title: string;
  tags?: string[];
  fields?: { label?: string; value: string }[];
}

// Load configuration from JSON file
const configPath = join(__dirname, 'env-config.json');
const ENV_CONFIG: EnvConfig = JSON.parse(readFileSync(configPath, 'utf8'));

class EnvManager {
  private vault = ENV_CONFIG.vault;
  private client: OnePasswordClient | null = null;

  constructor() {
    // Initialize the 1Password SDK client
    this.initializeClient();
  }

  private async initializeClient(): Promise<void> {
    try {
      // The SDK will automatically use the service account token from environment
      // or fall back to CLI authentication
      this.client = await createClient({
        auth: process.env.OP_SERVICE_ACCOUNT_TOKEN ?? undefined,
        integrationName: 'SkyDrop Environment Manager',
        integrationVersion: '1.0.0',
      });
    } catch {
      console.warn(
        '⚠️  Failed to initialize 1Password SDK, falling back to CLI methods'
      );
      this.client = null;
    }
  }

  async getSecretValue(tag: string, field: string): Promise<string | null> {
    try {
      if (this.client) {
        return await this.getSecretValueSDK(tag, field);
      } else {
        return await this.getSecretValueFallback(tag, field);
      }
    } catch (error) {
      console.warn(
        `Failed to get secret for tag: ${tag}, field: ${field}`,
        error
      );
      return null;
    }
  }

  private async getSecretValueSDK(
    tag: string,
    field: string
  ): Promise<string | null> {
    try {
      // Use the SDK to search for items with the specified tag
      const items = await this.client.items.listAll({
        vault: this.vault,
      });

      // Find items that match our tag
      const matchingItems = items.filter(
        (item: OpItem) => item.tags && item.tags.includes(tag)
      );

      if (matchingItems.length === 0) {
        return null;
      }

      const firstMatch = matchingItems[0];
      if (!firstMatch) return null;

      // Get the full item details including fields
      const item = await this.client.items.get(firstMatch.id, this.vault);

      // Find the field with the matching label
      const targetField = item.fields?.find(f => f.label === field);

      return targetField?.value ?? null;
    } catch {
      console.warn(`SDK method failed for ${tag}:${field}, trying fallback`);
      return await this.getSecretValueFallback(tag, field);
    }
  }

  private async getSecretValueFallback(
    tag: string,
    field: string
  ): Promise<string | null> {
    try {
      // Import here to avoid loading if SDK works
      const { execSync } = await import('child_process');

      // Fallback to CLI method (kept for compatibility)
      const listCommand = `op item list --vault="${this.vault}" --tags="${tag}" --format=json`;
      const listResult = execSync(listCommand, {
        encoding: 'utf8',
        stdio: 'pipe',
      });
      const items = JSON.parse(listResult);

      if (items.length === 0) {
        return null;
      }

      const firstItem = items[0];
      if (!firstItem) return null;

      // Get the field from the first matching item
      const itemId = firstItem.id;
      const getCommand = `op item get "${itemId}" --vault="${this.vault}" --fields="label=${field}" --format=json`;
      const getResult = execSync(getCommand, {
        encoding: 'utf8',
        stdio: 'pipe',
      });
      const fieldData = JSON.parse(getResult);

      return fieldData?.value ?? null;
    } catch {
      return null;
    }
  }

  async generateEnv(environment: string): Promise<string> {
    const config = ENV_CONFIG.environments[environment];
    if (!config) {
      throw new Error(`Unknown environment: ${environment}`);
    }

    // Initialize client if not already done
    if (!this.client) {
      await this.initializeClient();
    }

    // Validate client setup
    try {
      if (this.client) {
        await this.client.vaults.listAll();
      }
    } catch {
      // Fallback will be used automatically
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
      `# Method: ${this.client ? '1Password SDK' : '1Password CLI'}`,
      '',
    ];

    const missing: string[] = [];

    for (const { envKey, tag, field, required, value } of results) {
      if (value) {
        envLines.push(`${envKey}="${value}"`);
      } else {
        envLines.push(`# ${envKey}= # Missing: ${tag} → ${field}`);
        if (required) {
          missing.push(`${envKey} (${tag} → ${field})`);
        }
      }
    }

    if (missing.length > 0) {
      missing.forEach(item => console.log(`  - ${item}`));
    }

    return envLines.join('\n');
  }

  async writeEnvFile(environment: string): Promise<void> {
    const envContent = await this.generateEnv(environment);
    const filename = environment === 'dev' ? '.env' : `.env.${environment}`;

    writeFileSync(filename, envContent);
  }

  async copyToClipboard(environment: string): Promise<void> {
    const envContent = await this.generateEnv(environment);

    // Format for deployment platforms (key=value pairs)
    const deploymentFormat = envContent
      .split('\n')
      .filter(line => line && !line.startsWith('#'))
      .join('\n');

    try {
      const { execSync } = await import('child_process');
      execSync(`echo "${deploymentFormat}" | pbcopy`, { stdio: 'pipe' });
    } catch {
      // Fallback for systems without pbcopy
    }
  }
}

// CLI Interface
async function main() {
  const [command, environment] = process.argv.slice(2);

  if (!command || !environment) {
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
        process.exit(1);
    }
  } catch {
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
