'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Check,
  Star,
  Zap,
  Globe,
  Calculator,
  Calendar,
  MapPin,
  Cloud,
} from 'lucide-react';

const plans = [
  {
    name: 'Pro',
    price: 9.99,
    priceId: 'price_pro',
    description: 'Perfect for active skydivers',
    popular: true,
    features: [
      'Detailed pricing data for all dropzones',
      '7-day weather forecasts',
      'Currency conversion & cost calculator',
      'Saved searches & favorites',
      'Email alerts for weather & events',
      'Advanced filtering options',
      'Mobile app access',
      'Priority customer support',
    ],
    icon: Star,
  },
  {
    name: 'Trip Planner',
    price: 19.99,
    priceId: 'price_planner',
    description: 'For digital nomads & trip planners',
    popular: false,
    features: [
      'Everything in Pro',
      'Visa requirements by country',
      'Accommodation finder near dropzones',
      'Trip cost calculator with flights',
      'Internet speed data for nomads',
      'Local cost of living data',
      'Boogie & event calendar',
      'Downloadable trip guides',
      'Custom itinerary builder',
    ],
    icon: Globe,
  },
];

const testimonials = [
  {
    name: 'Sarah Chen',
    role: 'Digital Nomad & AFF Instructor',
    content:
      'SkyDrop saved me hours of research when planning my European skydiving tour. The visa info and cost calculator are game-changers!',
    avatar: '/avatars/sarah.jpg',
  },
  {
    name: 'Mike Rodriguez',
    role: 'Tandem Instructor',
    content:
      'I use SkyDrop to recommend dropzones to my students. The weather forecasts and pricing data help them plan their progression.',
    avatar: '/avatars/mike.jpg',
  },
  {
    name: 'Emma Thompson',
    role: 'BASE Jumper',
    content:
      'The detailed dropzone information and local insights have made my travels so much smoother. Worth every penny!',
    avatar: '/avatars/emma.jpg',
  },
];

export default function SubscribePage() {
  const handleSubscribe = async (priceId: string) => {
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          plan: priceId === 'price_pro' ? 'PRO' : 'PLANNER',
          successUrl: `${window.location.origin}/dashboard?success=true`,
          cancelUrl: `${window.location.origin}/subscribe?canceled=true`,
        }),
      });

      const { url } = await response.json();
      window.location.href = url;
    } catch (error) {
      console.error('Error creating checkout session:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Unlock the Full SkyDrop Experience
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Get access to detailed dropzone data, weather forecasts, trip
            planning tools, and everything you need to plan the perfect
            skydiving adventure.
          </p>
          <div className="flex items-center justify-center gap-6 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-green-500" />
              <span>7-day free trial</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-green-500" />
              <span>Cancel anytime</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-green-500" />
              <span>30-day money-back guarantee</span>
            </div>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto mb-16">
          {plans.map(plan => {
            const Icon = plan.icon;
            return (
              <Card
                key={plan.name}
                className={`relative ${plan.popular ? 'border-2 border-blue-500 shadow-xl' : 'border border-gray-200'}`}
              >
                {plan.popular && (
                  <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-blue-500 text-white px-4 py-1">
                    Most Popular
                  </Badge>
                )}
                <CardHeader className="text-center pb-4">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
                    <Icon className="h-8 w-8 text-blue-600" />
                  </div>
                  <CardTitle className="text-2xl font-bold">
                    {plan.name}
                  </CardTitle>
                  <CardDescription className="text-gray-600">
                    {plan.description}
                  </CardDescription>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-gray-900">
                      ${plan.price}
                    </span>
                    <span className="text-gray-500">/month</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <ul className="space-y-3">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <Check className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-700">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    onClick={() => handleSubscribe(plan.priceId)}
                    className={`w-full py-3 text-lg ${
                      plan.popular
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'bg-gray-900 hover:bg-gray-800 text-white'
                    }`}
                  >
                    Start Free Trial
                  </Button>
                  <p className="text-xs text-center text-gray-500">
                    7-day free trial • Cancel anytime
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Feature Highlights */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Everything You Need to Plan Your Next Jump
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                <MapPin className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">
                Detailed Dropzone Data
              </h3>
              <p className="text-sm text-gray-600">
                Pricing, aircraft, facilities, and local insights for 2,000+
                dropzones worldwide
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                <Cloud className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">
                Weather Forecasts
              </h3>
              <p className="text-sm text-gray-600">
                7-day weather forecasts with wind conditions and jump-ability
                scores
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                <Calculator className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">
                Cost Calculator
              </h3>
              <p className="text-sm text-gray-600">
                Calculate total trip costs including training, jumps,
                accommodation, and travel
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                <Calendar className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">
                Event Calendar
              </h3>
              <p className="text-sm text-gray-600">
                Never miss a boogie, competition, or special event at your
                favorite dropzones
              </p>
            </div>
          </div>
        </div>

        {/* Testimonials */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Trusted by Skydivers Worldwide
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="border border-gray-200">
                <CardContent className="p-6">
                  <p className="text-gray-700 mb-4 italic">
                    "{testimonial.content}"
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <span className="text-blue-600 font-semibold">
                        {testimonial.name
                          .split(' ')
                          .map(n => n[0])
                          .join('')}
                      </span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">
                        {testimonial.name}
                      </p>
                      <p className="text-sm text-gray-600">
                        {testimonial.role}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Frequently Asked Questions
          </h2>
          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Can I cancel anytime?
                </h3>
                <p className="text-gray-600">
                  Yes! You can cancel your subscription at any time. No
                  long-term commitments or cancellation fees.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-gray-900 mb-2">
                  What's included in the free trial?
                </h3>
                <p className="text-gray-600">
                  You get full access to all features for 7 days. No credit card
                  required to start.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-gray-900 mb-2">
                  How often is the data updated?
                </h3>
                <p className="text-gray-600">
                  Dropzone data is updated weekly, weather forecasts are updated
                  twice daily, and pricing information is verified monthly.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Do you offer refunds?
                </h3>
                <p className="text-gray-600">
                  Yes! We offer a 30-day money-back guarantee. If you're not
                  satisfied, we'll refund your payment in full.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
