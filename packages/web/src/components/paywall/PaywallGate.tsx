'use client';

import { ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Lock,
  Sparkles,
  TrendingUp,
  Globe,
  Calendar,
  Calculator,
} from 'lucide-react';
import { SUBSCRIPTION_PLANS, formatPrice } from '@/lib/stripe';

interface PaywallGateProps {
  children: ReactNode;
  feature: 'pricing' | 'weather' | 'guides' | 'trip-planner' | 'analytics';
  showPreview?: boolean;
  softLimit?: number; // For soft paywall (e.g., 3 free articles)
}

const FEATURE_CONFIG = {
  pricing: {
    title: 'Detailed Pricing Data',
    description:
      'Access complete pricing information for all dropzones worldwide',
    icon: Calculator,
    requiredPlan: 'PRO' as const,
  },
  weather: {
    title: '7-Day Weather Forecasts',
    description: 'Get extended weather forecasts to plan your jumps perfectly',
    icon: Globe,
    requiredPlan: 'PRO' as const,
  },
  guides: {
    title: 'Premium Skydiving Guides',
    description:
      'In-depth country guides with insider tips and local knowledge',
    icon: TrendingUp,
    requiredPlan: 'PRO' as const,
  },
  'trip-planner': {
    title: 'Advanced Trip Planning Tools',
    description:
      'Plan your skydiving trips with visa info, costs, and seasonal data',
    icon: Calendar,
    requiredPlan: 'PLANNER' as const,
  },
  analytics: {
    title: 'Dropzone Analytics',
    description: 'View detailed analytics and insights for your dropzone',
    icon: TrendingUp,
    requiredPlan: 'PRO' as const,
  },
};

export function PaywallGate({
  children,
  feature,
  showPreview = false,
  softLimit,
}: PaywallGateProps) {
  const router = useRouter();
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [articlesViewed, setArticlesViewed] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    try {
      // Check user subscription status
      const response = await fetch('/api/subscription/status');
      if (response.ok) {
        const data = await response.json();

        const config = FEATURE_CONFIG[feature];
        if (config.requiredPlan === 'PLANNER') {
          setHasAccess(data.plan === 'PLANNER');
        } else {
          setHasAccess(data.hasActiveSubscription);
        }
      } else {
        setHasAccess(false);
      }

      // Check soft paywall limit if applicable
      if (softLimit) {
        const viewedCount = parseInt(
          localStorage.getItem('articles_viewed') || '0'
        );
        setArticlesViewed(viewedCount);

        if (viewedCount >= softLimit && !hasAccess) {
          setHasAccess(false);
        } else if (softLimit && viewedCount < softLimit) {
          // Increment view count
          localStorage.setItem('articles_viewed', (viewedCount + 1).toString());
          setHasAccess(true);
        }
      }
    } catch (error) {
      console.error('Error checking access:', error);
      setHasAccess(false);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!hasAccess) {
    const config = FEATURE_CONFIG[feature];
    const Icon = config.icon;
    const plan = SUBSCRIPTION_PLANS[config.requiredPlan];

    return (
      <div className="max-w-2xl mx-auto p-4">
        {showPreview && (
          <div className="mb-6 opacity-50 blur-sm pointer-events-none">
            {children}
          </div>
        )}

        <Card className="border-2 border-blue-200 shadow-lg">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
              <Lock className="h-6 w-6 text-blue-600" />
            </div>
            <CardTitle className="text-2xl">{config.title}</CardTitle>
            <CardDescription className="text-base mt-2">
              {config.description}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {softLimit && articlesViewed >= softLimit && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center">
                <p className="text-sm text-amber-800">
                  You've reached your limit of {softLimit} free articles this
                  month
                </p>
              </div>
            )}

            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-lg">{plan.name}</h3>
                  <p className="text-2xl font-bold text-blue-600">
                    {formatPrice(plan.price)}/month
                  </p>
                </div>
                <Icon className="h-8 w-8 text-blue-500" />
              </div>

              <ul className="space-y-2 mb-6">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-start">
                    <Sparkles className="h-4 w-4 text-blue-500 mt-0.5 mr-2 flex-shrink-0" />
                    <span className="text-sm text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                className="w-full"
                size="lg"
                onClick={() =>
                  router.push(
                    `/subscribe?plan=${config.requiredPlan.toLowerCase()}`
                  )
                }
              >
                Unlock {plan.name}
              </Button>
            </div>

            <div className="text-center space-y-2">
              <p className="text-sm text-gray-600">
                7-day free trial • Cancel anytime
              </p>
              <Button
                variant="ghost"
                onClick={() => router.push('/subscribe')}
                className="text-blue-600 hover:text-blue-700"
              >
                View all plans
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
