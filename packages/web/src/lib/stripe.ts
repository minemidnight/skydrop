import Stripe from 'stripe';
import { loadStripe } from '@stripe/stripe-js';

// Server-side Stripe instance
export const stripe = new Stripe(
  process.env.STRIPE_SECRET_KEY || 'sk_test_dummy_key_for_build',
  {
    apiVersion: '2025-07-30.basil',
  }
);

// Client-side Stripe instance
let stripePromise: ReturnType<typeof loadStripe>;
export const getStripe = () => {
  if (!stripePromise) {
    stripePromise = loadStripe(
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ||
        'pk_test_dummy_key_for_build'
    );
  }
  return stripePromise;
};

// Subscription plans configuration
export const SUBSCRIPTION_PLANS = {
  PRO: {
    priceId: process.env.STRIPE_PRO_PRICE_ID || 'price_dummy_pro',
    name: 'SkyDrop Pro',
    price: 999, // $9.99 in cents
    interval: 'month' as const,
    features: [
      'Detailed pricing data for all dropzones',
      '7-day weather forecasts',
      'Currency conversion',
      'Saved searches and alerts',
      'Advanced filtering options',
      'Priority customer support',
    ],
  },
  PLANNER: {
    priceId: process.env.STRIPE_PLANNER_PRICE_ID || 'price_dummy_planner',
    name: 'Trip Planner',
    price: 1999, // $19.99 in cents
    interval: 'month' as const,
    features: [
      'Everything in Pro',
      'Visa requirements by country',
      'Accommodation recommendations',
      'Trip cost calculator',
      'Boogie calendar integration',
      'Offline access to guides',
      'Custom trip planning tools',
    ],
  },
} as const;

// Dropzone listing plans
export const DROPZONE_PLANS = {
  BASIC: {
    name: 'Basic Listing',
    price: 0,
    interval: 'month' as const,
    features: [
      'Standard directory listing',
      'Basic contact information',
      'Photo gallery (5 photos)',
      'User reviews display',
      'Basic analytics',
    ],
  },
  FEATURED: {
    priceId: process.env.STRIPE_FEATURED_PRICE_ID || 'price_dummy_featured',
    name: 'Featured Listing',
    price: 4900, // $49 in cents
    interval: 'month' as const,
    features: [
      'Everything in Basic',
      'Priority in search results',
      'Enhanced photo gallery (20 photos)',
      'Direct booking integration',
      'Advanced analytics dashboard',
      'Weather widget integration',
      'Social media integration',
    ],
  },
  PREMIUM: {
    priceId: process.env.STRIPE_PREMIUM_PRICE_ID || 'price_dummy_premium',
    name: 'Premium Partnership',
    price: 14900, // $149 in cents
    interval: 'month' as const,
    features: [
      'Everything in Featured',
      'Homepage featured placement',
      'Sponsored content opportunities',
      'Lead generation tools',
      'API access for your website',
      'Custom landing page creation',
      'Email marketing integration',
      'Dedicated account manager',
    ],
  },
} as const;

export type SubscriptionPlan = keyof typeof SUBSCRIPTION_PLANS;
export type DropzonePlan = keyof typeof DROPZONE_PLANS;

// Helper functions
export function formatPrice(priceInCents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(priceInCents / 100);
}

export function getSubscriptionPlan(plan: SubscriptionPlan) {
  return SUBSCRIPTION_PLANS[plan];
}

export function getDropzonePlan(plan: DropzonePlan) {
  return DROPZONE_PLANS[plan];
}
