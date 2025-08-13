#!/usr/bin/env tsx

import fs from 'fs';
import path from 'path';
import type { ProcessedData, ProcessedDropzone } from './process-dropzones';

const INPUT_FILE = path.join(
  __dirname,
  '..',
  'dzlocator',
  'aug-13-2025',
  'processed-dropzones.json'
);

interface AnalysisStats {
  totalDropzones: number;
  countries: Record<string, number>;
  usStates: Record<string, number>;
  dataCompleteness: {
    withWebsite: number;
    withEmail: number;
    withPhone: number;
    withCoordinates: number;
  };
  sampleInternational: ProcessedDropzone[];
}

function analyzeData(): AnalysisStats {
  console.log('USPA Dropzone Data Analysis');
  console.log('===========================\n');

  const data: ProcessedData = JSON.parse(fs.readFileSync(INPUT_FILE, 'utf8'));
  const dropzones = data.dropzones;

  console.log(`Total dropzones: ${dropzones.length}`);
  console.log(`Data fetched: ${data.metadata.fetchedAt}`);
  console.log(`Source: ${data.metadata.source}\n`);

  // Country breakdown
  const countries: Record<string, number> = {};
  dropzones.forEach(dz => {
    const country = dz.location.country || 'Unknown';
    countries[country] = (countries[country] || 0) + 1;
  });

  console.log('Dropzones by Country:');
  Object.entries(countries)
    .sort(([, a], [, b]) => b - a)
    .forEach(([country, count]) => {
      console.log(`  ${country}: ${count}`);
    });

  // US State breakdown (for US dropzones)
  const usDropzones = dropzones.filter(dz => dz.location.country === 'US');
  const states: Record<string, number> = {};
  usDropzones.forEach(dz => {
    const state = dz.location.state || 'Unknown';
    states[state] = (states[state] || 0) + 1;
  });

  console.log('\nTop 10 US States by Dropzone Count:');
  Object.entries(states)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .forEach(([state, count]) => {
      console.log(`  ${state}: ${count}`);
    });

  // Data quality checks
  const withWebsite = dropzones.filter(
    dz => dz.website && dz.website.trim()
  ).length;
  const withEmail = dropzones.filter(dz => dz.email && dz.email.trim()).length;
  const withPhone = dropzones.filter(dz => dz.phone && dz.phone.trim()).length;
  const withCoordinates = dropzones.filter(
    dz => dz.location.latitude && dz.location.longitude
  ).length;

  console.log('\nData Completeness:');
  console.log(
    `  With website: ${withWebsite} (${Math.round((withWebsite / dropzones.length) * 100)}%)`
  );
  console.log(
    `  With email: ${withEmail} (${Math.round((withEmail / dropzones.length) * 100)}%)`
  );
  console.log(
    `  With phone: ${withPhone} (${Math.round((withPhone / dropzones.length) * 100)}%)`
  );
  console.log(
    `  With coordinates: ${withCoordinates} (${Math.round((withCoordinates / dropzones.length) * 100)}%)`
  );

  // Sample international dropzones
  const international = dropzones
    .filter(dz => dz.location.country !== 'US')
    .slice(0, 5);
  if (international.length > 0) {
    console.log('\nSample International Dropzones:');
    international.forEach(dz => {
      console.log(`  ${dz.name} - ${dz.location.city}, ${dz.location.country}`);
    });
  }

  return {
    totalDropzones: dropzones.length,
    countries,
    usStates: states,
    dataCompleteness: {
      withWebsite,
      withEmail,
      withPhone,
      withCoordinates,
    },
    sampleInternational: international,
  };
}

// Run the script
if (require.main === module) {
  analyzeData();
}

export { analyzeData, type AnalysisStats };
