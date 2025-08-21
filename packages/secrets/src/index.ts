export { SecretManager } from './secret-manager.js';
export { createSecretManager } from './factory.js';
export type {
  SecretConfig,
  SecretValue,
  SecretTag,
  SecretManagerOptions,
} from './types.js';
export {
  SecretError,
  SecretNotFoundError,
  SecretValidationError,
} from './errors.js';
