#!/usr/bin/env tsx

import fs from 'fs';
import path from 'path';
import type { USPADropzone, CollectedData } from './fetch-dropzones';

// Types for processed data
interface ProcessedDropzone {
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

interface ProcessedData {
  metadata: {
    fetchedAt: string;
    totalResults: number;
    totalPages: number;
    actualResults: number;
    processedAt: string;
    processedResults: number;
    source: string;
  };
  dropzones: ProcessedDropzone[];
}

const INPUT_FILE = path.join(
  __dirname,
  '..',
  'dzlocator',
  'aug-13-2025',
  'all-dropzones.json'
);
const OUTPUT_FILE = path.join(
  __dirname,
  '..',
  'dzlocator',
  'aug-13-2025',
  'processed-dropzones.json'
);

function extractFieldValue(fields: any[], fieldName: string): any {
  const field = fields.find(f => f.Name === fieldName);
  return field ? field.Value : null;
}

function cleanWebsiteUrl(url: string | null): string | null {
  if (!url || typeof url !== 'string') return null;

  const trimmed = url.trim();
  if (!trimmed) return null;

  // Fix common URL issues
  if (trimmed.startsWith('www.') && !trimmed.includes('://')) {
    return `https://${trimmed}`;
  }

  if (!trimmed.includes('://') && trimmed.includes('.')) {
    return `https://${trimmed}`;
  }

  return trimmed;
}

function parseCoordinate(coord: string | null): number | null {
  if (!coord ?? typeof coord !== 'string') return null;

  // Handle degree/minute/second format like "6°32'06\"N"
  if (coord.includes('°')) {
    const match = coord.match(/(\d+)°(\d+)'(\d+)"([NSEW])/);
    if (match) {
      const [, degrees, minutes, seconds, direction] = match;
      let decimal =
        parseInt(degrees) + parseInt(minutes) / 60 + parseInt(seconds) / 3600;
      if (direction === 'S' ?? direction === 'W') {
        decimal = -decimal;
      }
      return decimal;
    }
  }

  // Handle regular decimal format
  const parsed = parseFloat(coord);
  return isNaN(parsed) ? null : parsed;
}

function processDropzones(): ProcessedData {
  console.log('Processing USPA dropzone data...');

  // Read the raw data
  const rawData: CollectedData = JSON.parse(
    fs.readFileSync(INPUT_FILE, 'utf8')
  );

  const processedDropzones: ProcessedDropzone[] = rawData.dropzones.map(dz => {
    const fields = dz.fields;

    const latitude = extractFieldValue(fields, 'Latitude');
    const longitude = extractFieldValue(fields, 'Longitude');

    return {
      id: dz.id,
      accountNumber: extractFieldValue(fields, 'AccountNumber'),
      name: extractFieldValue(fields, 'AccountName'),
      email: extractFieldValue(fields, 'Email'),
      website: cleanWebsiteUrl(extractFieldValue(fields, 'Website')),
      phone: extractFieldValue(fields, 'PhoneDZ'),
      airport: {
        name: extractFieldValue(fields, 'AirportName'),
        city: extractFieldValue(fields, 'AirportCity'),
      },
      location: {
        city: extractFieldValue(fields, 'PhysicalCity'),
        state: extractFieldValue(fields, 'PhysicalState'),
        country: extractFieldValue(fields, 'PhysicalCountry'),
        latitude: latitude
          ? String(parseCoordinate(latitude) ?? latitude)
          : null,
        longitude: longitude
          ? String(parseCoordinate(longitude) ?? longitude)
          : null,
      },
      logo: extractFieldValue(fields, 'Logo') ?? null,
      datePublished: dz.datePublished,
    };
  });

  // Create final processed data
  const processedData: ProcessedData = {
    metadata: {
      ...rawData.metadata,
      processedAt: new Date().toISOString(),
      processedResults: processedDropzones.length,
    },
    dropzones: processedDropzones,
  };

  return processedData;
}

function saveProcessedData(): void {
  const processedData = processDropzones();

  // Write processed data
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(processedData, null, 2));

  console.log(`Processed ${processedData.dropzones.length} dropzones`);
  console.log(`Output file: ${OUTPUT_FILE}`);

  // Show some sample data
  console.log('\nSample dropzone:');
  console.log(JSON.stringify(processedData.dropzones[0], null, 2));
}

// Run the script
if (require.main === module) {
  saveProcessedData();
}

export {
  processDropzones,
  saveProcessedData,
  type ProcessedDropzone,
  type ProcessedData,
};
