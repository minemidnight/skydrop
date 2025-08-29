import { nanoid } from 'nanoid';

// --- ID Generation ---
/**
 * Generates a secure, random, URL-friendly ID.
 * @param length The desired length of the ID. Defaults to 21.
 * @returns A random string.
 */
export function generateId(length = 21): string {
  return nanoid(length);
}

// --- Date Utilities ---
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

// --- Async Utilities ---
export const sleep = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

// --- String Utilities ---
export const slugify = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// --- Fetch Helper ---
export async function apiFetch(
  path: string,
  init?: RequestInit
): Promise<Response> {
  const base = process.env.API_BASE_URL ?? process.env.BASE_URL ?? '';
  const url = path.startsWith('http') ? path : `${base}${path}`;
  return fetch(url, init);
}