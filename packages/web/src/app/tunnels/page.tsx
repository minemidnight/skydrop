import { prisma } from '@/server/db';
import Link from 'next/link';
import { slugify } from '@/lib/slug';

export default async function TunnelsPage() {
  const tunnels = await prisma.dropzone.findMany({
    where: { indoorTunnel: true },
    orderBy: [{ country: 'asc' }, { name: 'asc' }],
    take: 500,
  });

  return (
    <div className="container mx-auto max-w-6xl px-4 py-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">
          Indoor Wind Tunnels
        </h1>
        <p className="text-sm text-zinc-600">
          Find dropzones with onsite or nearby wind tunnels.
        </p>
      </header>

      {tunnels.length === 0 ? (
        <p className="text-zinc-500">No tunnels found yet.</p>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {tunnels.map(t => (
            <li key={t.id} className="rounded-lg border bg-white p-4 shadow-sm">
              <h3 className="font-semibold">{t.name}</h3>
              <p className="text-sm text-zinc-600">
                {[t.city, t.region, t.country].filter(Boolean).join(', ')}
              </p>
              <div className="mt-2 flex gap-2">
                <Link
                  href={`/dropzone/${t.id}-${slugify(t.name)}`}
                  className="text-sm text-blue-600 underline"
                >
                  View
                </Link>
                {t.website && (
                  <a
                    href={t.website}
                    target="_blank"
                    className="text-sm text-zinc-600 underline"
                  >
                    Website
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
