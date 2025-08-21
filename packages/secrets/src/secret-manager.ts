import { execSync } from 'child_process';

import {
  SecretAuthenticationError,
  SecretError,
  SecretNotFoundError,
  SecretValidationError,
} from './errors.js';
import logger from './logger';
import {
  CachedSecret,
  SecretConfig,
  SecretConfigSchema,
  SecretQuery,
  SecretValue,
} from './types.js';

// Basic type for 1Password item structure
interface OpItem {
  id: string;
  title: string;
  vault: { name: string };
  category: string;
  fields?: { id: string; label?: string; value: string }[];
  tags?: string[];
  created_at?: string;
  updated_at?: string;
}

export class SecretManager {
  private cache = new Map<string, CachedSecret>();
  private config: SecretConfig;
  private opPath: string;
  private debug: boolean;

  constructor(
    config: Partial<SecretConfig> = {},
    opPath = 'op',
    debug = false
  ) {
    this.config = SecretConfigSchema.parse(config);
    this.opPath = opPath;
    this.debug = debug;
  }

  /**
   * Get a secret by title or tags
   */
  async getSecret(query: string | SecretQuery): Promise<SecretValue> {
    const cacheKey = this.getCacheKey(query);

    // Check cache first
    if (this.config.cache?.enabled) {
      const cached = this.cache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        this.log(`Cache hit for: ${cacheKey}`);
        return cached.value;
      }
    }

    try {
      const secret = await this.fetchSecret(query);

      // Cache the result
      if (this.config.cache?.enabled) {
        const ttl = (this.config.cache.ttl ?? 300) * 1000; // Convert to milliseconds
        this.cache.set(cacheKey, {
          value: secret,
          expiresAt: Date.now() + ttl,
        });
      }

      return secret;
    } catch (error) {
      throw new SecretError(
        `Failed to get secret: ${JSON.stringify(query)}`,
        error as Error
      );
    }
  }

  /**
   * Get multiple secrets by tags
   */
  async getSecretsByTags(tags: Record<string, string>): Promise<SecretValue[]> {
    try {
      const tagFilters = Object.entries(tags)
        .map(([key, value]) => `${key}=${value}`)
        .join(',');

      const command = [
        this.opPath,
        'item',
        'list',
        '--vault',
        this.config.vault,
        '--tags',
        tagFilters,
        '--format',
        'json',
      ];

      const output = this.executeCommand(command);
      const items: OpItem[] = JSON.parse(output);

      const secrets: SecretValue[] = [];
      for (const item of items) {
        const secret = await this.getSecretById(item.id);
        secrets.push(secret);
      }

      return secrets;
    } catch (error) {
      throw new SecretError(
        `Failed to get secrets by tags: ${JSON.stringify(tags)}`,
        error as Error
      );
    }
  }

  /**
   * Generate environment file from secrets with specific tags
   */
  async generateEnvFile(tags: Record<string, string>): Promise<string> {
    try {
      const secrets = await this.getSecretsByTags(tags);

      const envLines: string[] = [
        '# Auto-generated environment file',
        '# DO NOT EDIT - This file is generated from 1Password secrets',
        `# Generated at: ${new Date().toISOString()}`,
        '',
      ];

      for (const secret of secrets) {
        // Use the secret title as the environment variable name
        const envVarName = secret.title
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '_');
        envLines.push(`${envVarName}="${secret.value}"`);
      }

      return envLines.join('\n');
    } catch (error) {
      throw new SecretError(
        `Failed to generate env file: ${JSON.stringify(tags)}`,
        error as Error
      );
    }
  }

  /**
   * Validate 1Password CLI is available and authenticated
   */
  async validateSetup(): Promise<boolean> {
    try {
      // Check if op CLI is available
      this.executeCommand([this.opPath, '--version']);

      // Check if authenticated
      this.executeCommand([this.opPath, 'account', 'list']);

      // Check if vault exists
      this.executeCommand([this.opPath, 'vault', 'get', this.config.vault]);

      return true;
    } catch (error) {
      throw new SecretAuthenticationError(
        '1Password CLI setup validation failed',
        error as Error
      );
    }
  }

  /**
   * Clear the secret cache
   */
  clearCache(): void {
    this.cache.clear();
    this.log('Secret cache cleared');
  }

  private async fetchSecret(query: string | SecretQuery): Promise<SecretValue> {
    if (typeof query === 'string') {
      return this.getSecretByTitle(query);
    } else {
      if (query.title) {
        return this.getSecretByTitle(query.title, query.vault);
      } else if (query.tags) {
        const secrets = await this.getSecretsByTags(query.tags);
        if (secrets.length === 0) {
          throw new SecretNotFoundError(
            `No secrets found with tags: ${JSON.stringify(query.tags)}`
          );
        }
        if (secrets.length > 1) {
          throw new SecretValidationError(
            `Multiple secrets found with tags: ${JSON.stringify(query.tags)}`
          );
        }
        const secret = secrets[0];
        if (!secret) {
          throw new SecretNotFoundError(
            `No secret found with tags: ${JSON.stringify(query.tags)}`
          );
        }
        return secret;
      } else {
        throw new SecretValidationError(
          'Query must specify either title or tags'
        );
      }
    }
  }

  private async getSecretByTitle(
    title: string,
    vault?: string
  ): Promise<SecretValue> {
    try {
      const command = [
        this.opPath,
        'item',
        'get',
        title,
        '--vault',
        vault ?? this.config.vault,
        '--format',
        'json',
      ];

      const output = this.executeCommand(command);
      const item: OpItem = JSON.parse(output);

      return {
        id: item.id,
        title: item.title,
        value: this.extractSecretValue(item),
        vault: item.vault.name,
        tags: item.tags?.map(tag => ({ key: 'tag', value: tag })),
        createdAt: item.created_at,
        updatedAt: item.updated_at,
      };
    } catch (error) {
      throw new SecretNotFoundError(
        `Secret with title: ${title}`,
        error as Error
      );
    }
  }

  private async getSecretById(id: string): Promise<SecretValue> {
    try {
      const command = [this.opPath, 'item', 'get', id, '--format', 'json'];

      const output = this.executeCommand(command);
      const item: OpItem = JSON.parse(output);

      return {
        id: item.id,
        title: item.title,
        value: this.extractSecretValue(item),
        vault: item.vault.name,
        tags: item.tags?.map(tag => ({ key: 'tag', value: tag })),
        createdAt: item.created_at,
        updatedAt: item.updated_at,
      };
    } catch (error) {
      throw new SecretNotFoundError(`Secret with ID: ${id}`, error as Error);
    }
  }

  private extractSecretValue(item: OpItem): string {
    // For password items, get the password field
    if (item.category === 'PASSWORD') {
      const passwordField = item.fields?.find(f => f.id === 'password');
      return passwordField?.value ?? '';
    }

    // For other items, try to find a value field
    const valueField = item.fields?.find(
      f =>
        f.label?.toLowerCase().includes('value') ??
        f.label?.toLowerCase().includes('secret') ??
        f.id === 'password'
    );

    if (valueField) {
      return valueField.value ?? '';
    }

    // Fallback to the first field with a value
    const firstField = item.fields?.find(f => f.value);
    return firstField?.value ?? '';
  }

  private executeCommand(command: string[]): string {
    try {
      this.log(`Executing: ${command.join(' ')}`);
      const output = execSync(command.join(' '), {
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      return output.trim();
    } catch (error: unknown) {
      if (error instanceof Error) {
        this.log(`Command failed: ${error.message}`);
      }
      throw error;
    }
  }

  private getCacheKey(query: string | SecretQuery): string {
    if (typeof query === 'string') {
      return `${this.config.vault}:${query}`;
    }
    return `${this.config.vault}:${JSON.stringify(query)}`;
  }

  private log(message: string): void {
    if (this.debug) {
      logger.debug(`[SecretManager] ${message}`);
    }
  }
}
