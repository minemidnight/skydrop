'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { SUBSCRIPTION_PLANS, formatPrice } from '@/lib/stripe';
import { Check, Sparkles } from 'lucide-react';

interface SubscriptionModalProps {
  trigger?: React.ReactNode;
  defaultPlan?: 'PRO' | 'PLANNER';
  onClose?: () => void;
}

export function SubscriptionModal({
  trigger,
  defaultPlan = 'PRO',
  onClose,
}: SubscriptionModalProps) {
  const router = useRouter();
  const [selectedPlan, setSelectedPlan] = useState<'PRO' | 'PLANNER'>(
    defaultPlan
  );
  const [loading, setLoading] = useState(false);

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/subscriptions/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: selectedPlan }),
      });

      if (response.ok) {
        const { url } = await response.json();
        window.location.href = url;
      } else {
        // If not logged in, redirect to login with return URL
        router.push(
          `/api/auth/login?returnTo=/subscribe?plan=${selectedPlan.toLowerCase()}`
        );
      }
    } catch (error) {
      console.error('Subscription error:', error);
    } finally {
      setLoading(false);
    }
  };

  const plans = [
    { key: 'PRO' as const, ...SUBSCRIPTION_PLANS.PRO },
    { key: 'PLANNER' as const, ...SUBSCRIPTION_PLANS.PLANNER },
  ];

  return (
    <Dialog onOpenChange={(open: boolean) => !open && onClose?.()}>
      <DialogTrigger asChild>
        {trigger || <Button>Upgrade to Premium</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Choose Your Plan</DialogTitle>
          <DialogDescription>
            Unlock premium features and take your skydiving adventures to the
            next level
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2 mt-6">
          {plans.map(plan => (
            <div
              key={plan.key}
              onClick={() => setSelectedPlan(plan.key)}
              className={`
                relative rounded-lg border-2 p-6 cursor-pointer transition-all
                ${
                  selectedPlan === plan.key
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }
              `}
            >
              {plan.key === 'PLANNER' && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
                    MOST POPULAR
                  </span>
                </div>
              )}

              <div className="text-center mb-4">
                <h3 className="text-lg font-semibold">{plan.name}</h3>
                <div className="mt-2">
                  <span className="text-3xl font-bold">
                    {formatPrice(plan.price)}
                  </span>
                  <span className="text-gray-600">/month</span>
                </div>
              </div>

              <ul className="space-y-2">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-start text-sm">
                    <Check className="h-4 w-4 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                    <span className="text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>

              {selectedPlan === plan.key && (
                <div className="absolute top-2 right-2">
                  <div className="h-6 w-6 rounded-full bg-blue-600 flex items-center justify-center">
                    <Check className="h-4 w-4 text-white" />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-6 space-y-4">
          <Button
            onClick={handleSubscribe}
            disabled={loading}
            className="w-full"
            size="lg"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Processing...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Start 7-Day Free Trial
              </>
            )}
          </Button>

          <p className="text-center text-sm text-gray-600">
            No credit card required • Cancel anytime
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
