import { SecretManager } from './secret-manager.js';
import { SecretManagerOptions } from './types.js';

/**
 * Create a SecretManager instance with environment-specific configuration
 */
export function createSecretManager(
  options: SecretManagerOptions = {}
): SecretManager {
  const environment = process.env.NODE_ENV ?? 'development';

  const defaultConfig = {
    vault: 'skydrop',
    environment: environment as 'development' | 'staging' | 'production',
    cache: {
      enabled: environment !== 'production', // Disable cache in production for security
      ttl: environment === 'development' ? 600 : 300, // 10 min dev, 5 min others
    },
  };

  const config = {
    ...defaultConfig,
    ...options.config,
  };

  return new SecretManager(
    config,
    options.opPath ?? process.env.OP_CLI_PATH ?? 'op',
    options.debug ?? process.env.DEBUG === 'true'
  );
}
