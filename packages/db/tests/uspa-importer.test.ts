import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import type { PrismaClient } from '../src/generated/client/client.js';
import {
  cleanPhoneNumber,
  convertProcessedDropzones,
  getCurrencyForCountry,
  importUspaDropzones,
  normaliseCountryName,
  resolveProcessedDatasetPath,
  type ProcessedDataset,
} from '../src/seed/uspa-importer.js';

const tempPaths: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempPaths.splice(0).map(async tempPath => {
      await fs.rm(tempPath, { recursive: true, force: true });
    })
  );
});

describe('USPA dropzone importer utilities', () => {
  it('normalises country names and maps currencies', () => {
    expect(normaliseCountryName('  USA ')).toBe('US');
    expect(getCurrencyForCountry('Canada')).toBe('CAD');
    expect(getCurrencyForCountry(normaliseCountryName('COLOMBIA'))).toBe('COP');
    expect(getCurrencyForCountry(undefined)).toBe('USD');
  });

  it('cleans phone numbers by stripping unsupported characters', () => {
    expect(cleanPhoneNumber('(555) 555-0100 ext. 123')).toBe('(555) 555-0100 123');
    expect(cleanPhoneNumber(null)).toBeNull();
    expect(cleanPhoneNumber('   ')).toBeNull();
  });

  it('converts processed dropzones and skips invalid records', () => {
    const dataset: ProcessedDataset = {
      metadata: {
        fetchedAt: new Date().toISOString(),
        processedAt: new Date().toISOString(),
        processedResults: 2,
        actualResults: 2,
        totalPages: 1,
        totalResults: 2,
        source: 'https://example.com',
      },
      dropzones: [
        {
          id: 'dz-1',
          accountNumber: 123,
          name: 'Sample DZ',
          email: 'info@example.com',
          website: 'https://example.com',
          phone: '+1 (555) 555-0100',
          airport: { name: 'Example Airport', city: 'Townsville' },
          location: {
            city: 'Townsville',
            state: 'CA',
            country: 'US',
            latitude: '34.1234',
            longitude: '-118.1234',
          },
          logo: null,
          datePublished: new Date().toISOString(),
        },
        {
          id: 'dz-2',
          accountNumber: null,
          name: null,
          email: null,
          website: null,
          phone: null,
          airport: { name: null, city: null },
          location: {
            city: null,
            state: null,
            country: null,
            latitude: null,
            longitude: null,
          },
          logo: null,
          datePublished: new Date().toISOString(),
        },
      ],
    };

    const result = convertProcessedDropzones(dataset);

    expect(result.dropzones).toHaveLength(1);
    expect(result.dropzones[0]).toMatchObject({
      id: 'uspa_123',
      country: 'US',
      region: 'CA',
      description: 'Located at Example Airport',
    });
    expect(result.skipped).toEqual([
      { id: 'dz-2', name: null, reason: 'missingCoordinates' },
    ]);
  });

  it('resolves dataset paths from explicit input or environment', () => {
    const explicit = resolveProcessedDatasetPath({ datasetPath: '/tmp/example.json' });
    expect(explicit).toBe(path.resolve('/tmp/example.json'));

    const envResolved = resolveProcessedDatasetPath({
      env: { USPA_PROCESSED_DATA_PATH: './data.json' } as NodeJS.ProcessEnv,
      rootDir: '/repository',
    });
    expect(envResolved).toBe(path.resolve('./data.json'));
  });

  it('supports dry-run imports to inspect dataset statistics', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'uspa-import-test-'));
    tempPaths.push(tmpDir);

    const dataset: ProcessedDataset = {
      metadata: {
        fetchedAt: new Date().toISOString(),
        processedAt: new Date().toISOString(),
        processedResults: 1,
        actualResults: 1,
        totalPages: 1,
        totalResults: 1,
        source: 'https://example.com',
      },
      dropzones: [
        {
          id: 'dz-10',
          accountNumber: 456,
          name: 'Dry Run DZ',
          email: null,
          website: null,
          phone: null,
          airport: { name: null, city: null },
          location: {
            city: 'City',
            state: 'State',
            country: 'Canada',
            latitude: '12.34',
            longitude: '56.78',
          },
          logo: null,
          datePublished: new Date().toISOString(),
        },
      ],
    };

    const datasetPath = path.join(tmpDir, 'processed-dropzones.json');
    await fs.writeFile(datasetPath, JSON.stringify(dataset, null, 2));

    const prismaMock = {
      dropzone: { groupBy: async () => [] },
    } as unknown as PrismaClient;

    const result = await importUspaDropzones(prismaMock, {
      datasetPath,
      dryRun: true,
      batchSize: 25,
    });

    expect(result.datasetPath).toBe(datasetPath);
    expect(result.inserted).toBe(1);
    expect(result.batches).toBe(1);
    expect(result.skipped).toHaveLength(0);
  });
});
