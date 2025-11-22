import { PrismaClient } from '../src/generated/client/client.js';
import { importUspaDropzones } from '../src/seed/uspa-importer.js';

const prisma = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL } as any);

async function main(): Promise<void> {
  const result = await importUspaDropzones(prisma);

  const topCountries = await prisma.dropzone.groupBy({
    by: ['country'],
    _count: { country: true },
    orderBy: { _count: { country: 'desc' } },
    take: 10,
  });

  console.info('🌍 USPA Dropzone Import Complete');
  console.info(`📄 Dataset: ${result.datasetPath}`);
  console.info(`🆔 Snapshot processed at: ${result.metadata.processedAt}`);
  console.info(`✅ Inserted dropzones: ${result.inserted}`);
  if (result.skipped.length > 0) {
    console.warn('⚠️  Skipped dropzones due to missing data:');
    for (const skipped of result.skipped) {
      console.warn(` - ${skipped.id} (${skipped.name ?? 'Unknown'}) -> ${skipped.reason}`);
    }
  }

  console.info('\n📊 Top countries by dropzone count:');
  for (const country of topCountries) {
    console.info(` - ${country.country}: ${country._count.country}`);
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async error => {
    console.error('❌ Failed to seed database:', error);
    await prisma.$disconnect();
    process.exit(1);
  });
