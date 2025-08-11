'use client';

import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Lock, Star, Zap } from 'lucide-react';
import Link from 'next/link';

interface PaywallGateProps {
  isPremium: boolean;
  children: React.ReactNode;
  previewContent?: React.ReactNode;
  title?: string;
  description?: string;
  requiredPlan?: 'PRO' | 'PLANNER';
}

export function PaywallGate({
  isPremium,
  children,
  previewContent,
  title = 'Premium Content',
  description = 'Unlock detailed data and advanced features',
  requiredPlan = 'PRO',
}: PaywallGateProps) {
  const { user, subscription, isLoading } = useAuth();

  // Show loading state
  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="h-32 bg-gray-200 rounded-lg"></div>
      </div>
    );
  }

  // If not premium content, show normally
  if (!isPremium) {
    return <>{children}</>;
  }

  // Check if user has required subscription
  const hasAccess =
    subscription &&
    subscription.status === 'ACTIVE' &&
    (requiredPlan === 'PRO' || subscription.plan === 'PLANNER');

  if (hasAccess) {
    return <>{children}</>;
  }

  // Show paywall
  return (
    <div className="relative">
      {previewContent && (
        <div className="mb-6 opacity-50 pointer-events-none">
          {previewContent}
          <div className="absolute inset-0 bg-gradient-to-t from-white via-white/80 to-transparent" />
        </div>
      )}

      <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
            <Lock className="h-6 w-6 text-blue-600" />
          </div>
          <CardTitle className="text-xl font-bold text-gray-900">
            {title}
          </CardTitle>
          <CardDescription className="text-gray-600">
            {description}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-3">
            <PlanFeature
              icon={<Star className="h-4 w-4" />}
              text="Detailed pricing data for all dropzones"
            />
            <PlanFeature
              icon={<Zap className="h-4 w-4" />}
              text="7-day weather forecasts"
            />
            <PlanFeature
              icon={<Star className="h-4 w-4" />}
              text="Currency conversion & cost calculator"
            />
            <PlanFeature
              icon={<Zap className="h-4 w-4" />}
              text="Advanced filtering & saved searches"
            />
          </div>

          <div className="pt-4 space-y-3">
            {user ? (
              <Button asChild className="w-full" size="lg">
                <Link href="/subscribe">
                  Upgrade to {requiredPlan === 'PRO' ? 'Pro' : 'Trip Planner'} -
                  ${requiredPlan === 'PRO' ? '9.99' : '19.99'}/month
                </Link>
              </Button>
            ) : (
              <div className="space-y-2">
                <Button asChild className="w-full" size="lg">
                  <Link href="/auth/login?redirect=/subscribe">
                    Sign Up & Subscribe - $
                    {requiredPlan === 'PRO' ? '9.99' : '19.99'}/month
                  </Link>
                </Button>
                <p className="text-xs text-center text-gray-500">
                  Already have an account?{' '}
                  <Link
                    href="/auth/login"
                    className="text-blue-600 hover:underline"
                  >
                    Sign in
                  </Link>
                </p>
              </div>
            )}

            <p className="text-xs text-center text-gray-500">
              Cancel anytime • 7-day free trial
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function PlanFeature({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex-shrink-0 text-blue-600">{icon}</div>
      <span className="text-sm text-gray-700">{text}</span>
    </div>
  );
}
