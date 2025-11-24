import { prisma } from '@skydrop/db';

async function generateSitemap() {
  const dropzones = await prisma.dropzone.findMany({
    select: {
      id: true,
      country: true,
      region: true,
      updatedAt: true,
    },
  });

  const baseUrl = 'https://skydrop.zone';
  const now = new Date().toISOString();

  const urls: string[] = [
    // Static pages
    `<url><loc>${baseUrl}/</loc><lastmod>${now}</lastmod><priority>1.0</priority></url>`,
    `<url><loc>${baseUrl}/for-dropzones</loc><lastmod>${now}</lastmod><priority>0.8</priority></url>`,
  ];

  // Dropzone detail pages
  for (const dz of dropzones) {
    urls.push(
      `<url><loc>${baseUrl}/dropzone/${dz.id}</loc><lastmod>${dz.updatedAt.toISOString()}</lastmod><priority>0.9</priority></url>`
    );
  }

  // Country/region pages
  const locations = await prisma.dropzone.groupBy({
    by: ['country', 'region'],
    where: { region: { not: null } },
  });

  const countries = new Set<string>();
  for (const loc of locations) {
    if (loc.country) {
      countries.add(loc.country);
      const countrySlug = loc.country.toLowerCase().replace(/\s+/g, '-');
      
      if (loc.region) {
        const regionSlug = loc.region.toLowerCase().replace(/\s+/g, '-');
        urls.push(
          `<url><loc>${baseUrl}/country/${countrySlug}/${regionSlug}</loc><lastmod>${now}</lastmod><priority>0.7</priority></url>`
        );
      }
    }
  }

  // Country pages
  for (const country of countries) {
    const countrySlug = country.toLowerCase().replace(/\s+/g, '-');
    urls.push(
      `<url><loc>${baseUrl}/country/${countrySlug}</loc><lastmod>${now}</lastmod><priority>0.6</priority></url>`
    );
  }

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  console.log(sitemap);
}

generateSitemap()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
