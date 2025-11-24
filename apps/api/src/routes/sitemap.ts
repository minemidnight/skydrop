import { Hono } from 'hono';
import { prisma } from '@skydrop/db';

const app = new Hono();

app.get('/sitemap.xml', async (c) => {
  const dropzones = await prisma.dropzone.findMany({
    select: {
      id: true,
      country: true,
      region: true,
      updatedAt: true,
    },
  });

  const baseUrl = process.env.VITE_APP_URL || 'https://skydrop.zone';
  const now = new Date().toISOString();

  const urls: string[] = [
    `<url><loc>${baseUrl}/</loc><lastmod>${now}</lastmod><priority>1.0</priority></url>`,
    `<url><loc>${baseUrl}/for-dropzones</loc><lastmod>${now}</lastmod><priority>0.8</priority></url>`,
  ];

  for (const dz of dropzones) {
    urls.push(
      `<url><loc>${baseUrl}/dropzone/${dz.id}</loc><lastmod>${dz.updatedAt.toISOString()}</lastmod><priority>0.9</priority></url>`
    );
  }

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

  c.header('Content-Type', 'application/xml');
  return c.text(sitemap);
});

export default app;
