import { type ClassValue, clsx } from 'clsx';
import { nanoid } from 'nanoid';
import { twMerge } from 'tailwind-merge';

// --- ClassName Merging ---
/**
 * Merges Tailwind CSS classes with support for conditional classes.
 * @param inputs A list of class values to merge.
 * @returns A string of merged class names.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- ID Generation ---
/**
 * Generates a secure, random, URL-friendly ID.
 * @param length The desired length of the ID. Defaults to 21.
 * @returns A random string.
 */
export function generateId(length = 21): string {
  return nanoid(length);
}

// --- Formatting ---
/**
 * Formats a number as a currency string.
 * @param price The number to format.
 * @param currency The ISO currency code. Defaults to 'USD'.
 * @returns A formatted currency string (e.g., "$250.00").
 */
export function formatPrice(price: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}

/**
 * Formats a date or date string into a long-form date.
 * @param date The date or string to format.
 * @returns A formatted date string (e.g., "August 29, 2025").
 */
export function formatDate(date: Date | string) {
  const dateObj = new Date(date);

  // Check if date is invalid
  if (isNaN(dateObj.getTime())) {
    throw new Error('Invalid date format');
  }

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(dateObj);
}

// --- String Manipulation ---
/**
 * Converts a string into a URL-friendly slug.
 * @param text The string to slugify.
 * @returns A slugified string.
 */
export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '');
}

/**
 * Converts a slug back into a human-readable, title-cased string.
 * @param slug The slug to unslugify.
 * @returns A title-cased string.
 */
export function unslugify(slug: string) {
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// --- Async Utilities ---
/**
 * Sleeps for the specified number of milliseconds.
 * @param ms The number of milliseconds to sleep.
 * @returns A promise that resolves after the specified time.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// --- API Utilities ---
/**
 * Fetches data from an API endpoint.
 * @param url The URL to fetch from. If relative, will be prepended with API_BASE_URL.
 * @param options Fetch options.
 * @returns A promise that resolves to the response data.
 */
export async function apiFetch<T = any>(
  url: string,
  options?: RequestInit
): Promise<T> {
  // If URL is relative and API_BASE_URL is set, prepend it
  const fullUrl = url.startsWith('http')
    ? url
    : `${process.env.API_BASE_URL || ''}${url}`;

  const response = await fetch(fullUrl, options);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  return response.json();
}
