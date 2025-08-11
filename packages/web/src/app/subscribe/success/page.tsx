'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { CheckCircle, ArrowRight, Star } from 'lucide-react';
import Link from 'next/link';

export default function SubscriptionSuccessPage() {
  const { user, subscription, refreshAuth } = useAuth();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Refresh auth to get updated subscription status
    if (refreshAuth) {
      refreshAuth();
    }

    // Set loading to false after a short delay
    setTimeout(() => setIsLoading(false), 1000);
  }, [refreshAuth]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50 flex items-center justify-center">
        <div className="animate-pulse text-center">
          <div className="h-8 w-48 bg-gray-200 rounded mx-auto mb-4"></div>
          <div className="h-4 w-32 bg-gray-200 rounded mx-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto text-center">
          {/* Success Icon */}
          <div className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
            <CheckCircle className="h-12 w-12 text-green-600" />
          </div>

          {/* Success Message */}
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Welcome to SkyDrop {subscription?.plan || 'Pro'}! 🎉
          </h1>

          <p className="text-xl text-gray-600 mb-8">
            Your subscription is now active. You have full access to all premium
            features.
          </p>

          {/* Plan Details Card */}
          <Card className="mb-8 border-2 border-green-200 bg-gradient-to-br from-green-50 to-blue-50">
            <CardHeader>
              <CardTitle className="flex items-center justify-center gap-2">
                <Star className="h-5 w-5 text-green-600" />
                Your {subscription?.plan || 'Pro'} Plan is Active
              </CardTitle>
              <CardDescription>
                You now have access to all premium features
              </CardDescription>
            </CardHeader>

            <CardContent>
              <div className="grid gap-3 text-left">
                <FeatureItem text="Detailed pricing data for all dropzones" />
                <FeatureItem text="7-day weather forecasts" />
                <FeatureItem text="Currency conversion & cost calculator" />
                <FeatureItem text="Advanced filtering & saved searches" />
                {subscription?.plan === 'PLANNER' && (
                  <>
                    <FeatureItem text="Visa requirements by country" />
                    <FeatureItem text="Trip planning tools" />
                    <FeatureItem text="Boogie calendar integration" />
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Next Steps */}
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-gray-900">
              What's Next?
            </h2>

            <div className="grid gap-4 md:grid-cols-2">
              <Button asChild size="lg" className="h-auto p-4">
                <Link href="/" className="flex items-center gap-2">
                  <span>Explore Dropzones</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>

              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-auto p-4"
              >
                <Link href="/profile" className="flex items-center gap-2">
                  <span>Manage Subscription</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Support */}
          <div className="mt-12 p-6 bg-white rounded-lg border">
            <h3 className="font-semibold text-gray-900 mb-2">
              Need Help Getting Started?
            </h3>
            <p className="text-gray-600 mb-4">
              Our team is here to help you make the most of your SkyDrop
              subscription.
            </p>
            <Button asChild variant="outline">
              <Link href="/support">Contact Support</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureItem({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-3">
      <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0" />
      <span className="text-sm text-gray-700">{text}</span>
    </div>
  );
}
