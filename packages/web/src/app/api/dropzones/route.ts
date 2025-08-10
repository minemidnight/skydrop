import { prisma } from '@/server/db';
import { dropzoneFilterSchema } from '@/lib/validation';
import type { Prisma } from '@prisma/client';
import { haversineDistanceKm } from '@/lib/geo';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const raw = Object.fromEntries(searchParams.entries()) as Record<
    string,
    string
  >;
  const parsed = dropzoneFilterSchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json({ error: 'Invalid filters' }, { status: 400 });
  }
  const {
    q,
    country,
    maxPrice,
    hasAff,
    indoorTunnel,
    isYearRound,
    lat,
    lon,
    radiusKm,
  } = parsed.data;

  const orClauses: Prisma.DropzoneWhereInput[] = [
    ...(q
      ? [
          { name: { contains: q } },
          { city: { contains: q } },
          { region: { contains: q } },
          { country: { contains: q } },
        ]
      : []),
    ...(typeof maxPrice === 'number'
      ? [{ priceTandem: { lte: maxPrice } }, { priceAff: { lte: maxPrice } }]
      : []),
  ];

  const where: Prisma.DropzoneWhereInput = {
    ...(country ? { country } : {}),
    ...(typeof hasAff === 'boolean' ? { hasAff } : {}),
    ...(typeof indoorTunnel === 'boolean' ? { indoorTunnel } : {}),
    ...(typeof isYearRound === 'boolean' ? { isYearRound } : {}),
    ...(orClauses.length > 0 ? { OR: orClauses } : {}),
  };

  const result = await prisma.dropzone.findMany({
    where,
    orderBy: [{ country: 'asc' }, { name: 'asc' }],
    take: 500,
  });

  let dropzones = result;
  if (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    typeof radiusKm === 'number'
  ) {
    dropzones = result.filter(
      d =>
        haversineDistanceKm(
          { lat, lon },
          { lat: d.latitude, lon: d.longitude }
        ) <= radiusKm
    );
  }

  return Response.json({ dropzones });
}
