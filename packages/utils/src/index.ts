import { randomBytes } from 'crypto';

// Date utilities
export const formatDate = (date: Date): string => {
  if (isNaN(date.getTime())) {
    throw new Error('Invalid date format');
  }
  const datePart = date.toISOString().split('T')[0];
  if (!datePart) {
    throw new Error('Invalid date format');
  }
  return datePart;
};

// Async utilities
export const sleep = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

// String utilities
export const slugify = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Fetch helper for server/client with base URL env
export async function apiFetch(
  path: string,
  init?: RequestInit
): Promise<Response> {
  const base = process.env.API_BASE_URL ?? process.env.BASE_URL ?? '';
  const url = path.startsWith('http') ? path : `${base}${path}`;
  return fetch(url, init);
}

/**
 * Generates a secure, random ID.
 * @param length The desired length of the ID.
 * @returns A hex-encoded random string.
 */
export function generateId(length: number): string {
  const bytes = randomBytes(Math.ceil(length / 2));
  return bytes.toString('hex').slice(0, length);
}
