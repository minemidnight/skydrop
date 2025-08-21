import { createHash } from 'crypto';

import { nanoid } from 'nanoid';

const API_KEY_LENGTH = 64;

/**
 * Generates a secure, random API key with a given prefix.
 * @param prefix - The prefix for the key (e.g., 'sdk'). Defaults to 'sdk'.
 * @returns The generated API key.
 */
export function generateApiKey(prefix = 'sdk'): string {
  return `${prefix}_${nanoid(API_KEY_LENGTH)}`;
}

/**
 * Hashes an API key using SHA-256 for secure storage.
 * @param apiKey - The plain text API key.
 * @returns The SHA-256 hash of the key.
 */
export async function hashApiKey(apiKey: string): Promise<string> {
  return createHash('sha256').update(apiKey).digest('hex');
}
