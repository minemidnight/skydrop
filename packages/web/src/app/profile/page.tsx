import { prisma } from '@/server/db';
import { getCurrentUser } from '@/lib/session';
import Link from 'next/link';

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <main className="container mx-auto max-w-3xl px-4 py-10">
        <h1 className="mb-4 text-2xl font-bold">Sign in</h1>
        <p className="text-sm text-zinc-500 mb-6">
          Use your email address to receive a magic link. No password needed.
        </p>
        <form
          action={async formData => {
            'use server';
            const email = String(formData.get('email') || '');
            const res = await fetch(
              process.env.NEXT_PUBLIC_BASE_URL
                ? new URL(
                    '/api/auth/login',
                    process.env.NEXT_PUBLIC_BASE_URL
                  ).toString()
                : '/api/auth/login',
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
              }
            );
            const data = await res.json();
            console.log('Magic link token (dev):', data.token);
          }}
          className="space-y-3"
        >
          <input
            name="email"
            type="email"
            required
            placeholder="you@example.com"
            className="input w-full"
          />
          <button className="rounded-md border px-3 py-2 text-sm">
            Send magic link
          </button>
        </form>
        <p className="mt-4 text-xs text-zinc-500">
          In development, the token is returned by the API and logged to server
          console.
        </p>
      </main>
    );
  }

  const saved = await prisma.savedDropzone.findMany({
    where: { userId: user.id },
    include: { dropzone: true },
  });

  return (
    <main className="container mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-4 text-2xl font-bold">Profile</h1>
      <p className="mb-8 text-sm text-zinc-500">Signed in as {user.email}</p>
      <h2 className="mb-2 text-lg font-semibold">Saved dropzones</h2>
      {saved.length === 0 && (
        <p className="text-sm text-zinc-500">No saved dropzones yet.</p>
      )}
      <ul className="space-y-2">
        {saved.map(s => (
          <li key={s.id} className="rounded-md border p-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">{s.dropzone.name}</div>
                <div className="text-xs text-zinc-500">
                  {[s.dropzone.city, s.dropzone.region, s.dropzone.country]
                    .filter(Boolean)
                    .join(', ')}
                </div>
              </div>
              <Link
                href={`/api/dropzones/${s.dropzoneId}`}
                className="text-xs text-zinc-500 underline"
              >
                View
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
