import { createClient } from '@1password/sdk';

import {
  SecretAuthenticationError,
  SecretError,
  SecretNotFoundError,
  SecretValidationError,
} from './errors.js';
import logger from './logger.js';
import {
  CachedSecret,
  SecretConfig,
  SecretConfigSchema,
  SecretQuery,
  SecretValue,
} from './types.js';

// Deriving the client type directly from the SDK's createClient function.
type OnePasswordClient = Awaited<ReturnType<typeof createClient>>;

// Basic type for 1Password item from the SDK
interface OpItem {
  id: string;
  title: string;
  tags?: string[];
  fields?: { id: string; label?: string; value: string }[];
  createdAt?: Date;
  updatedAt?: Date;
}

export class SecretManager {
  private cache = new Map<string, CachedSecret>();
  private config: SecretConfig;
  private client: OnePasswordClient | null = null;
  private clientInitialization: Promise<void> | null = null;
  private debug: boolean;

  constructor(config: Partial<SecretConfig> = {}, debug = false) {
    this.config = SecretConfigSchema.parse(config);
    this.debug = debug;
    this.clientInitialization = this.initializeClient();
  }

  private async initializeClient(): Promise<void> {
    const token = process.env.OP_SERVICE_ACCOUNT_TOKEN;

    if (!token) {
      throw new SecretAuthenticationError(
        'OP_SERVICE_ACCOUNT_TOKEN is not set. The SecretManager requires a service account token to initialize.'
      );
    }

    try {
      this.client = await createClient({
        auth: token,
        integrationName: 'SkyDrop Secret Manager',
        integrationVersion: '1.0.0',
      });
      // Verify connection by listing vaults.
      await this.client.vaults.list();
      this.log('1Password SDK client initialized successfully.');
    } catch (error) {
      this.log('Failed to initialize 1Password SDK client.', 'error');
      this.client = null;
      throw new SecretAuthenticationError(
        'Failed to initialize 1Password SDK client. Ensure OP_SERVICE_ACCOUNT_TOKEN is valid.',
        error as Error
      );
    }
  }

  private async getClient(): Promise<OnePasswordClient> {
    if (this.clientInitialization) {
      await this.clientInitialization;
    }
    if (!this.client) {
      throw new SecretAuthenticationError('1Password client is not available.');
    }
    return this.client;
  }

  /**
   * Get a secret by title or tags
   */
  async getSecret(query: string | SecretQuery): Promise<SecretValue> {
    const cacheKey = this.getCacheKey(query);

    if (this.config.cache?.enabled) {
      const cached = this.cache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        this.log(`Cache hit for: ${cacheKey}`);
        return cached.value;
      }
    }

    try {
      const secret = await this.fetchSecret(query);

      if (this.config.cache?.enabled) {
        const ttl = (this.config.cache.ttl ?? 300) * 1000;
        this.cache.set(cacheKey, {
          value: secret,
          expiresAt: Date.now() + ttl,
        });
        this.log(`Cached secret: ${cacheKey}`);
      }

      return secret;
    } catch (error) {
      if (error instanceof SecretError) throw error;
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
      const client = await this.getClient();
      const vaultName = this.config.vault;

      const items = await client.items.list(vaultName);

      const requiredTags = Object.entries(tags).map(
        ([key, value]) => `${key}=${value}`
      );

      const matchingItems = items.filter((item: OpItem) =>
        requiredTags.every(tag => item.tags?.includes(tag))
      );

      if (matchingItems.length === 0) {
        return [];
      }

      const secrets: SecretValue[] = [];
      for (const item of matchingItems) {
        const fullItem = await client.items.get(item.id, vaultName);
        secrets.push(this.transformOpItemToSecretValue(fullItem, vaultName));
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
   * Validate 1Password SDK is available and authenticated
   */
  async validateSetup(): Promise<boolean> {
    try {
      await this.getClient();
      return true;
    } catch (error) {
      throw new SecretAuthenticationError(
        '1Password SDK setup validation failed',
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
    }
    if (query.title) {
      return this.getSecretByTitle(query.title, query.vault);
    }
    if (query.tags) {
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
    }
    throw new SecretValidationError('Query must specify either title or tags');
  }

  private async getSecretByTitle(
    title: string,
    vault?: string
  ): Promise<SecretValue> {
    const client = await this.getClient();
    const vaultName = vault ?? this.config.vault;

    try {
      const item = await client.items.get(title, vaultName);
      return this.transformOpItemToSecretValue(item, vaultName);
    } catch (error) {
      throw new SecretNotFoundError(
        `Secret with title "${title}" in vault "${vaultName}"`,
        error as Error
      );
    }
  }

  private transformOpItemToSecretValue(
    item: OpItem,
    vaultName: string
  ): SecretValue {
    return {
      id: item.id,
      title: item.title,
      value: this.extractSecretValue(item),
      vault: vaultName,
      tags: item.tags?.map((tag: string) => {
        const [key, value] = tag.split('=');
        return { key: key ?? tag, value: value ?? '' };
      }),
      createdAt: item.createdAt?.toISOString(),
      updatedAt: item.updatedAt?.toISOString(),
    };
  }

  private extractSecretValue(item: OpItem): string {
    const passwordField = item.fields?.find(
      f => f.id === 'password' || f.label?.toLowerCase() === 'password'
    );
    if (passwordField) return passwordField.value ?? '';

    const valueField = item.fields?.find(f =>
      f.label?.toLowerCase().includes('value')
    );
    if (valueField) return valueField.value ?? '';

    const firstField = item.fields?.find(f => f.value);
    return firstField?.value ?? '';
  }

  private getCacheKey(query: string | SecretQuery): string {
    const vault =
      typeof query === 'object'
        ? (query.vault ?? this.config.vault)
        : this.config.vault;
    const queryString =
      typeof query === 'string' ? query : JSON.stringify(query);
    return `${vault}:${queryString}`;
  }

  private log(message: string, level: 'info' | 'error' = 'info'): void {
    if (this.debug) {
      const logMessage = `[SecretManager] ${message}`;
      if (level === 'error') {
        logger.error(logMessage);
      } else {
        logger.info(logMessage);
      }
    }
  }
}
