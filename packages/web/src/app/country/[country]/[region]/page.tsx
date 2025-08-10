import { prisma } from '@/server/db';
import DropzoneCard from '@/components/DropzoneCard';
import type { Metadata } from 'next';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ country: string; region: string }>;
}): Promise<Metadata> {
  const { country, region } = await params;
  return {
    title: `Skydiving in ${region}, ${country} — SkyDrop Directory`,
    description: `Find dropzones, pricing, and training options in ${region}, ${country}.`,
  };
}

export default async function RegionPage({
  params,
}: {
  params: Promise<{ country: string; region: string }>;
}) {
  const { country, region } = await params;
  const dropzones = await prisma.dropzone.findMany({
    where: { country, region },
    orderBy: { name: 'asc' },
  });
  return (
    <main className="container mx-auto max-w-5xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold">
        Dropzones in {region}, {country}
      </h1>
      <div className="space-y-3">
        {dropzones.map(dz => (
          <DropzoneCard
            key={dz.id}
            id={dz.id}
            name={dz.name}
            country={dz.country}
            city={dz.city}
            region={dz.region}
            priceTandem={dz.priceTandem}
            priceAff={dz.priceAff}
            website={dz.website}
            currency={dz.currency}
          />
        ))}
      </div>
    </main>
  );
}
