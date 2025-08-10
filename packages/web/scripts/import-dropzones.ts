#!/usr/bin/env tsx
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function parseCSV(text: string): string[][] {
  return text
    .trim()
    .split(/\r?\n/)
    .map(line => line.split(',').map(s => s.trim().replace(/^"|"$/g, '')));
}

async function main() {
  const file = process.argv[2];
  if (!file)
    throw new Error('Usage: pnpm tsx scripts/import-dropzones.ts <file.csv>');
  const csv = readFileSync(resolve(file), 'utf8');
  const rows = parseCSV(csv);
  const [header, ...data] = rows;
  if (!header) {
    throw new Error('CSV file has no header row');
  }
  const idx = (key: string) => header.indexOf(key);

  let created = 0;
  let updated = 0;

  for (const row of data) {
    const name = row[idx('name')];
    if (!name) continue;

    const payload = {
      name,
      country: row[idx('country')] || 'Unknown',
      region: row[idx('region')] || null,
      city: row[idx('city')] || null,
      latitude: Number(row[idx('latitude')]),
      longitude: Number(row[idx('longitude')]),
      currency: (row[idx('currency')] || 'USD') as string,
      priceTandem: row[idx('priceTandem')]
        ? Number(row[idx('priceTandem')])
        : null,
      priceAff: row[idx('priceAff')] ? Number(row[idx('priceAff')]) : null,
      website: row[idx('website')] || null,
    };

    const existing = await prisma.dropzone.findFirst({ where: { name } });
    if (existing) {
      await prisma.dropzone.update({
        where: { id: existing.id },
        data: payload,
      });
      updated += 1;
    } else {
      await prisma.dropzone.create({ data: payload });
      created += 1;
    }
  }
  console.log(
    `Imported ${data.length} rows. Created ${created}, Updated ${updated}.`
  );
}

main().finally(() => prisma.$disconnect());
