#!/usr/bin/env tsx

import fs from 'fs';
import path from 'path';
import type { ProcessedDropzone, ProcessedData } from './process-dropzones';

interface PrismaDropzone {
  name: string;
  country: string;
  region?: string;
  city?: string;
  latitude: number;
  longitude: number;
  currency: string;
  priceTandem?: number;
  priceAff?: number;
  website?: string;
  phone?: string;
  email?: string;
  description?: string;
  altitudeMeters?: number;
  aircraft?: any;
  facilities?: any;
  isYearRound: boolean;
  indoorTunnel: boolean;
  hasAff: boolean;
  rating?: number;
  openingMonths?: any;
}

const INPUT_FILE = path.join(
  __dirname,
  '..',
  'dzlocator',
  'aug-13-2025',
  'processed-dropzones.json'
);
const OUTPUT_FILE = path.join(
  __dirname,
  '..',
  '..',
  '..',
  'packages',
  'web',
  'prisma',
  'seed-uspa.ts'
);

// Country to currency mapping
const COUNTRY_CURRENCY_MAP: Record<string, string> = {
  US: 'USD',
  Canada: 'CAD',
  'United Arab Emirates': 'AED',
  France: 'EUR',
  Germany: 'EUR',
  Spain: 'EUR',
  COLOMBIA: 'COP',
  Morocco: 'MAD',
  'United Kingdom': 'GBP',
  Australia: 'AUD',
  'New Zealand': 'NZD',
  Switzerland: 'CHF',
  Norway: 'NOK',
  Sweden: 'SEK',
  Denmark: 'DKK',
  Japan: 'JPY',
  'South Korea': 'KRW',
  Brazil: 'BRL',
  Mexico: 'MXN',
  Argentina: 'ARS',
  Chile: 'CLP',
  'South Africa': 'ZAR',
  Thailand: 'THB',
  Malaysia: 'MYR',
  Singapore: 'SGD',
  Philippines: 'PHP',
  Indonesia: 'IDR',
  India: 'INR',
  China: 'CNY',
  Russia: 'RUB',
  Turkey: 'TRY',
  Israel: 'ILS',
  Egypt: 'EGP',
  Kenya: 'KES',
  Nigeria: 'NGN',
};

function getCurrencyForCountry(country: string): string {
  return COUNTRY_CURRENCY_MAP[country] || 'USD';
}

function parseCoordinate(coord: string | null): number | null {
  if (!coord) return null;

  const parsed = parseFloat(coord);
  return isNaN(parsed) ? null : parsed;
}

function cleanPhoneNumber(phone: string | null): string | null {
  if (!phone) return null;

  // Remove common formatting and keep only digits, +, -, (, ), and spaces
  return phone.replace(/[^\d+\-() ]/g, '').trim() || null;
}

function generateRegionFromState(
  state: string | null,
  country: string
): string | null {
  if (!state) return null;

  // For US, use state as region
  if (country === 'US') {
    return state;
  }

  // For other countries, use state/province as region
  return state;
}

function convertUSPAToDropzone(
  uspaDropzone: ProcessedDropzone
): PrismaDropzone | null {
  const latitude = parseCoordinate(uspaDropzone.location.latitude);
  const longitude = parseCoordinate(uspaDropzone.location.longitude);

  // Skip dropzones without valid coordinates
  if (latitude === null || longitude === null) {
    console.warn(`Skipping ${uspaDropzone.name} - missing coordinates`);
    return null;
  }

  // Skip dropzones without a name
  if (!uspaDropzone.name) {
    console.warn(`Skipping dropzone ${uspaDropzone.id} - missing name`);
    return null;
  }

  const country = uspaDropzone.location.country || 'Unknown';
  const currency = getCurrencyForCountry(country);

  return {
    name: uspaDropzone.name,
    country: country,
    region: generateRegionFromState(uspaDropzone.location.state, country),
    city: uspaDropzone.location.city || undefined,
    latitude: latitude,
    longitude: longitude,
    currency: currency,
    website: uspaDropzone.website || undefined,
    phone: cleanPhoneNumber(uspaDropzone.phone) || undefined,
    email: uspaDropzone.email || undefined,
    description: uspaDropzone.airport.name
      ? `Located at ${uspaDropzone.airport.name}`
      : undefined,
    isYearRound: true, // Default assumption
    indoorTunnel: false, // Default assumption
    hasAff: true, // Default assumption for USPA dropzones
  };
}

function generateSeedFile(): void {
  console.log('Generating Prisma seed file from USPA data...');

  // Read processed USPA data
  const uspaData: ProcessedData = JSON.parse(
    fs.readFileSync(INPUT_FILE, 'utf8')
  );

  // Convert to Prisma format
  const prismaDropzones: PrismaDropzone[] = [];
  let skippedCount = 0;

  for (const uspaDropzone of uspaData.dropzones) {
    const converted = convertUSPAToDropzone(uspaDropzone);
    if (converted) {
      prismaDropzones.push(converted);
    } else {
      skippedCount++;
    }
  }

  console.log(`Converted ${prismaDropzones.length} dropzones`);
  console.log(`Skipped ${skippedCount} dropzones due to missing data`);

  // Generate TypeScript seed file
  const seedFileContent = `import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Generated from USPA data on ${new Date().toISOString()}
// Source: ${uspaData.metadata.source}
// Total dropzones: ${prismaDropzones.length}

async function main() {
  console.log('🌍 Seeding database with USPA dropzone data...');
  
  // Clear existing dropzones
  await prisma.dropzone.deleteMany();
  console.log('🗑️  Cleared existing dropzones');

  // Insert USPA dropzones in batches to avoid memory issues
  const batchSize = 50;
  const batches = [];
  
  for (let i = 0; i < dropzones.length; i += batchSize) {
    batches.push(dropzones.slice(i, i + batchSize));
  }
  
  console.log(\`📦 Inserting \${dropzones.length} dropzones in \${batches.length} batches...\`);
  
  for (let i = 0; i < batches.length; i++) {
    await prisma.dropzone.createMany({
      data: batches[i],
      skipDuplicates: true,
    });
    console.log(\`✅ Batch \${i + 1}/\${batches.length} completed\`);
  }
  
  console.log('🎉 USPA dropzone seeding completed!');
  
  // Show some statistics
  const totalCount = await prisma.dropzone.count();
  const countryStats = await prisma.dropzone.groupBy({
    by: ['country'],
    _count: { country: true },
    orderBy: { _count: { country: 'desc' } },
    take: 10,
  });
  
  console.log(\`\\n📊 Database Statistics:\`);
  console.log(\`Total dropzones: \${totalCount}\`);
  console.log(\`Top countries:\`);
  countryStats.forEach(stat => {
    console.log(\`  \${stat.country}: \${stat._count.country}\`);
  });
}

const dropzones = ${JSON.stringify(prismaDropzones, null, 2)};

main()
  .catch(e => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
`;

  // Write the seed file
  fs.writeFileSync(OUTPUT_FILE, seedFileContent);

  console.log(`✅ Generated seed file: ${OUTPUT_FILE}`);
  console.log(
    `📊 Contains ${prismaDropzones.length} dropzones from ${Object.keys(COUNTRY_CURRENCY_MAP).length} countries`
  );

  // Show country breakdown
  const countryBreakdown: Record<string, number> = {};
  prismaDropzones.forEach(dz => {
    countryBreakdown[dz.country] = (countryBreakdown[dz.country] || 0) + 1;
  });

  console.log('\n🌍 Country breakdown:');
  Object.entries(countryBreakdown)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .forEach(([country, count]) => {
      console.log(`  ${country}: ${count}`);
    });
}

// Run the script
if (require.main === module) {
  generateSeedFile();
}

export { generateSeedFile };
