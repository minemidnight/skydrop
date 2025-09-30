import fs from 'node:fs/promises';
import path from 'node:path';

import type { Prisma, PrismaClient } from '../generated/client/index.js';

export interface ProcessedDropzone {
  id: string;
  accountNumber: number | null;
  name: string | null;
  email: string | null;
  website: string | null;
  phone: string | null;
  airport: {
    name: string | null;
    city: string | null;
  };
  location: {
    city: string | null;
    state: string | null;
    country: string | null;
    latitude: string | null;
    longitude: string | null;
  };
  logo: string | null;
  datePublished: string;
}

export interface ProcessedDatasetMetadata {
  fetchedAt: string;
  totalResults: number;
  totalPages: number;
  actualResults: number;
  processedAt: string;
  processedResults: number;
  source: string;
}

export interface ProcessedDataset {
  metadata: ProcessedDatasetMetadata;
  dropzones: ProcessedDropzone[];
}

export interface DropzoneConversionResult {
  dropzones: Prisma.DropzoneCreateManyInput[];
  skipped: Array<{ id: string; name: string | null; reason: 'missingCoordinates' | 'missingName' }>;
}

export interface ImportOptions {
  datasetPath?: string;
  snapshot?: string;
  batchSize?: number;
  dryRun?: boolean;
  env?: NodeJS.ProcessEnv;
  logger?: Pick<typeof console, 'info' | 'warn' | 'error'>;
}

export interface ImportResult {
  datasetPath: string;
  inserted: number;
  batches: number;
  skipped: DropzoneConversionResult['skipped'];
  metadata: ProcessedDatasetMetadata;
}

const DEFAULT_SNAPSHOT = 'aug-13-2025';
const PROCESSED_FILENAME = 'processed-dropzones.json';
const DATASET_PATH_ENV = 'USPA_PROCESSED_DATA_PATH';
const SNAPSHOT_ENV = 'USPA_DATASET_SNAPSHOT';
const DEFAULT_BATCH_SIZE = 75;

const COUNTRY_CURRENCY_MAP: Record<string, string> = {
  US: 'USD',
  'UNITED STATES': 'USD',
  CANADA: 'CAD',
  'UNITED ARAB EMIRATES': 'AED',
  FRANCE: 'EUR',
  GERMANY: 'EUR',
  SPAIN: 'EUR',
  COLOMBIA: 'COP',
  MOROCCO: 'MAD',
  'UNITED KINGDOM': 'GBP',
  AUSTRALIA: 'AUD',
  'NEW ZEALAND': 'NZD',
  SWITZERLAND: 'CHF',
  NORWAY: 'NOK',
  SWEDEN: 'SEK',
  DENMARK: 'DKK',
  JAPAN: 'JPY',
  'SOUTH KOREA': 'KRW',
  BRAZIL: 'BRL',
  MEXICO: 'MXN',
  ARGENTINA: 'ARS',
  CHILE: 'CLP',
  'SOUTH AFRICA': 'ZAR',
  THAILAND: 'THB',
  MALAYSIA: 'MYR',
  SINGAPORE: 'SGD',
  PHILIPPINES: 'PHP',
  INDONESIA: 'IDR',
  INDIA: 'INR',
  CHINA: 'CNY',
  RUSSIA: 'RUB',
  TURKEY: 'TRY',
  ISRAEL: 'ILS',
  EGYPT: 'EGP',
  KENYA: 'KES',
  NIGERIA: 'NGN',
};

const COUNTRY_NORMALISATION_MAP: Record<string, string> = {
  USA: 'US',
  'UNITED STATES OF AMERICA': 'US',
  UAE: 'United Arab Emirates',
  COLOMBIA: 'Colombia',
};

/**
 * Resolve the absolute path to the processed USPA dataset JSON file.
 */
export function resolveProcessedDatasetPath(options: {
  datasetPath?: string;
  snapshot?: string;
  env?: NodeJS.ProcessEnv;
  rootDir?: string;
  processedFilename?: string;
} = {}): string {
  if (options.datasetPath) {
    return path.resolve(options.datasetPath);
  }

  const env = options.env ?? process.env;
  const envPath = env[DATASET_PATH_ENV];
  if (envPath) {
    return path.resolve(envPath);
  }

  const snapshot = options.snapshot ?? env[SNAPSHOT_ENV] ?? DEFAULT_SNAPSHOT;
  const processedFilename = options.processedFilename ?? PROCESSED_FILENAME;

  const rootDir = options.rootDir ?? path.resolve(__dirname, '..', '..', '..', '..');

  return path.resolve(
    rootDir,
    'raw-data',
    'uspa.org',
    'dzlocator',
    snapshot,
    processedFilename
  );
}

export async function loadProcessedDataset(datasetPath: string): Promise<ProcessedDataset> {
  const fileContent = await fs.readFile(datasetPath, 'utf8');
  const parsed = JSON.parse(fileContent) as ProcessedDataset;

  if (!parsed || !Array.isArray(parsed.dropzones) || !parsed.metadata) {
    throw new Error(`Processed dataset at ${datasetPath} is missing required fields`);
  }

  return parsed;
}

function parseCoordinate(value: string | null): number | null {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function cleanNullableString(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function cleanPhoneNumber(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const cleaned = value.replace(/[^\d+\-() ]/g, '').trim();
  const normalized = cleaned.replace(/\s+/g, ' ');
  return normalized.length > 0 ? normalized : null;
}

export function normaliseCountryName(country: string | null): string | null {
  if (!country) {
    return null;
  }

  const trimmed = country.trim();
  if (!trimmed) {
    return null;
  }

  const upper = trimmed.toUpperCase();
  if (COUNTRY_NORMALISATION_MAP[upper]) {
    return COUNTRY_NORMALISATION_MAP[upper];
  }

  return trimmed;
}

export function getCurrencyForCountry(country: string | null | undefined): string {
  if (!country) {
    return 'USD';
  }

  const upper = country.toUpperCase();
  return COUNTRY_CURRENCY_MAP[upper] ?? COUNTRY_CURRENCY_MAP[country] ?? 'USD';
}

function buildDropzoneId(processed: ProcessedDropzone): string {
  const identifier = processed.accountNumber ?? processed.id;
  return `uspa_${identifier}`;
}

export function convertProcessedDropzones(dataset: ProcessedDataset): DropzoneConversionResult {
  const result: DropzoneConversionResult = { dropzones: [], skipped: [] };

  for (const dropzone of dataset.dropzones) {
    const latitude = parseCoordinate(dropzone.location.latitude);
    const longitude = parseCoordinate(dropzone.location.longitude);

    if (latitude === null || longitude === null) {
      result.skipped.push({
        id: dropzone.id,
        name: dropzone.name,
        reason: 'missingCoordinates',
      });
      continue;
    }

    const name = cleanNullableString(dropzone.name);
    if (!name) {
      result.skipped.push({
        id: dropzone.id,
        name: dropzone.name,
        reason: 'missingName',
      });
      continue;
    }

    const normalisedCountry = normaliseCountryName(dropzone.location.country);
    const currency = getCurrencyForCountry(normalisedCountry);

    const record: Prisma.DropzoneCreateManyInput = {
      id: buildDropzoneId(dropzone),
      name,
      country: normalisedCountry ?? 'Unknown',
      region: cleanNullableString(dropzone.location.state),
      city: cleanNullableString(dropzone.location.city),
      latitude,
      longitude,
      currency,
      website: cleanNullableString(dropzone.website),
      phone: cleanPhoneNumber(dropzone.phone),
      email: cleanNullableString(dropzone.email),
      description: dropzone.airport.name
        ? `Located at ${dropzone.airport.name.trim()}`
        : null,
      isYearRound: true,
      indoorTunnel: false,
      hasAff: true,
    };

    result.dropzones.push(record);
  }

  return result;
}

async function clearDropzoneDependencies(prisma: PrismaClient): Promise<void> {
  await prisma.$transaction([
    prisma.weatherData.deleteMany(),
    prisma.listingAnalytics.deleteMany(),
    prisma.dropzoneListing.deleteMany(),
    prisma.savedDropzone.deleteMany(),
    prisma.review.deleteMany(),
    prisma.dropzone.deleteMany(),
  ]);
}

async function insertDropzones(
  prisma: PrismaClient,
  dropzones: Prisma.DropzoneCreateManyInput[],
  batchSize: number
): Promise<number> {
  if (dropzones.length === 0) {
    return 0;
  }

  let inserted = 0;
  for (let index = 0; index < dropzones.length; index += batchSize) {
    const batch = dropzones.slice(index, index + batchSize);
    await prisma.dropzone.createMany({ data: batch, skipDuplicates: false });
    inserted += batch.length;
  }

  return inserted;
}

export async function importUspaDropzones(
  prisma: PrismaClient,
  options: ImportOptions = {}
): Promise<ImportResult> {
  const logger = options.logger ?? console;
  const datasetPath = resolveProcessedDatasetPath({
    ...(options.datasetPath ? { datasetPath: options.datasetPath } : {}),
    ...(options.snapshot ? { snapshot: options.snapshot } : {}),
    ...(options.env ? { env: options.env } : {}),
  });

  logger.info(`Loading USPA processed dataset from ${datasetPath}`);
  const dataset = await loadProcessedDataset(datasetPath);
  const { dropzones, skipped } = convertProcessedDropzones(dataset);

  logger.info(
    `Preparing to import ${dropzones.length} dropzones (skipped ${skipped.length})`
  );

  if (options.dryRun) {
    return {
      datasetPath,
      inserted: dropzones.length,
      batches: Math.ceil(dropzones.length / (options.batchSize ?? DEFAULT_BATCH_SIZE)),
      skipped,
      metadata: dataset.metadata,
    };
  }

  await clearDropzoneDependencies(prisma);

  const batchSize = options.batchSize ?? DEFAULT_BATCH_SIZE;
  const inserted = await insertDropzones(prisma, dropzones, batchSize);

  logger.info(
    `Imported ${inserted} dropzones from USPA dataset processed at ${dataset.metadata.processedAt}`
  );

  return {
    datasetPath,
    inserted,
    batches: Math.ceil(inserted / batchSize) || 0,
    skipped,
    metadata: dataset.metadata,
  };
}
