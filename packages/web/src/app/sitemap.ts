import type { MetadataRoute } from 'next';
import { prisma } from '@/server/db';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_BASE_URL || 'https://skydrop.directory';

  let dropzones: Array<{
    id: string;
    updatedAt: Date;
    country: string;
    region: string | null;
  }> = [];

  const shouldQueryDb = process.env.GENERATE_DYNAMIC_SITEMAP === 'true';

  if (shouldQueryDb) {
    try {
      // Get all dropzones for individual dropzone pages
      dropzones = await prisma.dropzone.findMany({
        select: { id: true, updatedAt: true, country: true, region: true },
      });
    } catch (error) {
      console.warn(
        'Database not available during sitemap generation, using static sitemap'
      );
    }
  }

  // Get unique countries and regions for location-based pages
  const countries = [...new Set(dropzones.map(d => d.country))];
  // const regions = [...new Set(dropzones.map(d => d.region).filter(Boolean))];

  const sitemap: MetadataRoute.Sitemap = [
    // Main pages
    {
      url: `${base}/`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${base}/submit`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${base}/profile`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },

    // Legal pages
    {
      url: `${base}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${base}/terms`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },

    // Individual dropzone pages
    ...dropzones.map(dropzone => ({
      url: `${base}/dropzone/${dropzone.id}`,
      lastModified: dropzone.updatedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),

    // Country pages
    ...countries.map(country => ({
      url: `${base}/country/${encodeURIComponent(country)}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),

    // Region pages (country/region combination)
    ...dropzones
      .filter(d => d.region)
      .map(dropzone => ({
        url: `${base}/country/${encodeURIComponent(dropzone.country)}/${encodeURIComponent(dropzone.region!)}`,
        lastModified: new Date(),
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      })),
  ];

  return sitemap;
}
