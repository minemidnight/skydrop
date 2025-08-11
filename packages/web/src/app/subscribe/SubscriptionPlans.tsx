'use client';

import { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import { SUBSCRIPTION_PLANS, formatPrice } from '@/lib/stripe';
import CheckoutForm from './CheckoutForm';
import type { User } from '@prisma/client';

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!
);

interface SubscriptionPlansProps {
  user: User;
}

export default function SubscriptionPlans({ user }: SubscriptionPlansProps) {
  const [selectedPlan, setSelectedPlan] = useState<'PRO' | 'PLANNER' | null>(
    null
  );
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  const handlePlanSelect = async (plan: 'PRO' | 'PLANNER') => {
    setSelectedPlan(plan);
    // We'll set up the payment intent in the CheckoutForm
  };

  if (selectedPlan && clientSecret) {
    return (
      <Elements stripe={stripePromise} options={{ clientSecret }}>
        <CheckoutForm
          plan={selectedPlan}
          user={user}
          onBack={() => {
            setSelectedPlan(null);
            setClientSecret(null);
          }}
          onClientSecret={setClientSecret}
        />
      </Elements>
    );
  }

  if (selectedPlan) {
    return (
      <CheckoutForm
        plan={selectedPlan}
        user={user}
        onBack={() => setSelectedPlan(null)}
        onClientSecret={setClientSecret}
      />
    );
  }

  return (
    <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
      {/* Pro Plan */}
      <div className="bg-white rounded-lg shadow-lg p-8 relative">
        <div className="text-center mb-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-2">SkyDrop Pro</h3>
          <div className="text-4xl font-bold text-blue-600 mb-2">
            {formatPrice(SUBSCRIPTION_PLANS.PRO.price)}
            <span className="text-lg text-gray-600 font-normal">/month</span>
          </div>
          <p className="text-gray-600">Perfect for regular skydivers</p>
        </div>

        <ul className="space-y-4 mb-8">
          {SUBSCRIPTION_PLANS.PRO.features.map((feature, index) => (
            <li key={index} className="flex items-start">
              <svg
                className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="text-gray-700">{feature}</span>
            </li>
          ))}
        </ul>

        <button
          onClick={() => handlePlanSelect('PRO')}
          className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-700 transition-colors"
        >
          Choose Pro Plan
        </button>
      </div>

      {/* Planner Plan */}
      <div className="bg-white rounded-lg shadow-lg p-8 relative border-2 border-blue-500">
        <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
          <span className="bg-blue-500 text-white px-4 py-1 rounded-full text-sm font-medium">
            Most Popular
          </span>
        </div>

        <div className="text-center mb-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-2">
            Trip Planner
          </h3>
          <div className="text-4xl font-bold text-blue-600 mb-2">
            {formatPrice(SUBSCRIPTION_PLANS.PLANNER.price)}
            <span className="text-lg text-gray-600 font-normal">/month</span>
          </div>
          <p className="text-gray-600">For digital nomads and trip planners</p>
        </div>

        <ul className="space-y-4 mb-8">
          {SUBSCRIPTION_PLANS.PLANNER.features.map((feature, index) => (
            <li key={index} className="flex items-start">
              <svg
                className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="text-gray-700">{feature}</span>
            </li>
          ))}
        </ul>

        <button
          onClick={() => handlePlanSelect('PLANNER')}
          className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-700 transition-colors"
        >
          Choose Planner
        </button>
      </div>
    </div>
  );
}
