import { prisma } from '@/server/db';
import { getCurrentUser } from '@/lib/session';
import Link from 'next/link';
import { slugify } from '@/lib/slug';
import PublicProfileCard from '@/components/PublicProfileCard';
import { SubscriptionService } from '@/lib/subscription';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, CreditCard, Calendar, AlertCircle } from 'lucide-react';
import { formatPrice } from '@/lib/stripe';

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

  const subscription = await SubscriptionService.getUserSubscription(user.id);

  return (
    <main className="container mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-4 h1">Profile</h1>
      <div className="mb-6">
        <PublicProfileCard
          name={user.email?.split('@')[0] || 'Skydiver'}
          bio="Skydiver and adventure seeker"
        />
      </div>

      {/* Subscription Section */}
      <div className="mb-8">
        <h2 className="mb-4 text-lg font-semibold">Subscription</h2>
        {subscription && subscription.status === 'ACTIVE' ? (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center">
                    <Sparkles className="h-5 w-5 mr-2 text-blue-600" />
                    {subscription.plan === 'PLANNER'
                      ? 'Trip Planner'
                      : 'SkyDrop Pro'}
                  </CardTitle>
                  <CardDescription>Premium features active</CardDescription>
                </div>
                <Badge variant="default" className="bg-green-600">
                  Active
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Current period ends</p>
                  <p className="font-medium">
                    {subscription.currentPeriodEnd
                      ? new Date(
                          subscription.currentPeriodEnd
                        ).toLocaleDateString()
                      : 'End of trial'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Monthly price</p>
                  <p className="font-medium">
                    {subscription.plan === 'PLANNER' ? '$19.99' : '$9.99'}
                  </p>
                </div>
              </div>

              {subscription.cancelAtPeriodEnd && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <div className="flex items-center">
                    <AlertCircle className="h-4 w-4 text-amber-600 mr-2" />
                    <p className="text-sm text-amber-800">
                      Your subscription will end on{' '}
                      {new Date(
                        subscription.currentPeriodEnd!
                      ).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <Button variant="outline" size="sm" asChild>
                  <a href="/api/stripe/portal">
                    <CreditCard className="h-4 w-4 mr-2" />
                    Manage Billing
                  </a>
                </Button>
                {subscription.plan === 'PRO' && (
                  <Button variant="outline" size="sm" asChild>
                    <a href="/subscribe">
                      <Sparkles className="h-4 w-4 mr-2" />
                      Upgrade to Trip Planner
                    </a>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-gray-100 flex items-center justify-center">
                  <Sparkles className="h-6 w-6 text-gray-400" />
                </div>
                <h3 className="font-semibold mb-2">No active subscription</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Unlock premium features to enhance your skydiving experience
                </p>
                <Button asChild>
                  <a href="/subscribe">View Plans</a>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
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
                href={`/dropzone/${s.dropzoneId}-${slugify(s.dropzone.name)}`}
                className="text-xs text-blue-600 underline"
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
