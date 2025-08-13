'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { SUBSCRIPTION_PLANS, DROPZONE_PLANS, formatPrice } from '@/lib/stripe';
import { Check, X, Sparkles, Building2, Users } from 'lucide-react';

interface PricingTableProps {
  type?: 'user' | 'dropzone';
  currentPlan?: string;
  onSelectPlan?: (plan: string) => void;
}

export function PricingTable({
  type = 'user',
  currentPlan,
  onSelectPlan,
}: PricingTableProps) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  const handleSelectPlan = async (planKey: string, priceId?: string) => {
    if (onSelectPlan) {
      onSelectPlan(planKey);
      return;
    }

    if (!priceId || planKey === 'BASIC') {
      return; // Basic plan is free
    }

    setLoading(planKey);
    try {
      const response = await fetch('/api/subscriptions/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan: planKey,
          type: type === 'dropzone' ? 'dropzone' : 'user',
        }),
      });

      if (response.ok) {
        const { url } = await response.json();
        window.location.href = url;
      } else {
        router.push(
          `/api/auth/login?returnTo=/subscribe?plan=${planKey.toLowerCase()}&type=${type}`
        );
      }
    } catch (error) {
      console.error('Subscription error:', error);
    } finally {
      setLoading(null);
    }
  };

  const plans =
    type === 'user'
      ? [
          {
            key: 'FREE',
            name: 'Explorer',
            price: 0,
            features: [
              'Basic dropzone directory',
              'Map search',
              'Basic contact info',
              'User reviews',
              'Limited weather data',
              '3 premium articles/month',
            ],
            included: [true, true, true, true, false, false],
          },
          {
            key: 'PRO',
            ...SUBSCRIPTION_PLANS.PRO,
            included: [true, true, true, true, true, true],
          },
          {
            key: 'PLANNER',
            ...SUBSCRIPTION_PLANS.PLANNER,
            included: [true, true, true, true, true, true],
          },
        ]
      : [
          {
            key: 'BASIC',
            ...DROPZONE_PLANS.BASIC,
            included: [true, true, false, false, false, false],
          },
          {
            key: 'FEATURED',
            ...DROPZONE_PLANS.FEATURED,
            included: [true, true, true, true, false, false],
          },
          {
            key: 'PREMIUM',
            ...DROPZONE_PLANS.PREMIUM,
            included: [true, true, true, true, true, true],
          },
        ];

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {plans.map((plan, index) => {
        const isCurrentPlan = currentPlan === plan.key;
        const isPremium = plan.key === 'PLANNER' || plan.key === 'PREMIUM';

        return (
          <Card
            key={plan.key}
            className={`relative overflow-hidden ${
              isPremium ? 'border-2 border-blue-600 shadow-xl' : ''
            }`}
          >
            {isPremium && (
              <div className="absolute top-0 right-0 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-semibold px-3 py-1 rounded-bl-lg">
                RECOMMENDED
              </div>
            )}

            <CardHeader>
              <div className="flex items-center justify-between mb-2">
                <CardTitle className="text-xl">{plan.name}</CardTitle>
                {type === 'user' ? (
                  <Users className="h-5 w-5 text-gray-400" />
                ) : (
                  <Building2 className="h-5 w-5 text-gray-400" />
                )}
              </div>
              <div className="flex items-baseline">
                <span className="text-3xl font-bold">
                  {plan.price === 0 ? 'Free' : formatPrice(plan.price)}
                </span>
                {plan.price > 0 && (
                  <span className="text-gray-600 ml-1">/month</span>
                )}
              </div>
              {plan.key !== 'FREE' &&
                plan.key !== 'BASIC' &&
                'interval' in plan && (
                  <CardDescription className="mt-2">
                    {plan.interval === 'month'
                      ? 'Billed monthly'
                      : 'Billed annually'}
                  </CardDescription>
                )}
            </CardHeader>

            <CardContent className="space-y-4">
              <ul className="space-y-2">
                {plan.features.map((feature, featureIndex) => (
                  <li key={featureIndex} className="flex items-start text-sm">
                    <Check className="h-4 w-4 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                    <span className="text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                variant={
                  isCurrentPlan
                    ? 'outline'
                    : isPremium
                      ? 'default'
                      : 'secondary'
                }
                className="w-full"
                disabled={isCurrentPlan || loading === plan.key}
                onClick={() =>
                  handleSelectPlan(plan.key, (plan as any).priceId)
                }
              >
                {loading === plan.key ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                    Processing...
                  </>
                ) : isCurrentPlan ? (
                  'Current Plan'
                ) : plan.price === 0 ? (
                  'Get Started'
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Upgrade Now
                  </>
                )}
              </Button>

              {!isCurrentPlan && plan.price > 0 && (
                <p className="text-center text-xs text-gray-600">
                  7-day free trial included
                </p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
