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
  TrendingUp,
  Users,
  Globe,
  BarChart3,
  Star,
  Zap,
} from 'lucide-react';

const plans = [
  {
    name: 'Basic',
    price: 0,
    description: 'Get started with essential listing features',
    popular: false,
    features: [
      'Standard directory listing',
      'Basic contact information',
      'User reviews and ratings',
      'Photo gallery (5 photos)',
      'Basic analytics',
      'Email support',
    ],
    cta: 'Claim Your Listing',
    ctaVariant: 'outline' as const,
  },
  {
    name: 'Featured',
    price: 49,
    description: 'Stand out and attract more jumpers',
    popular: true,
    features: [
      'Everything in Basic',
      'Priority in search results',
      'Enhanced photo gallery (20 photos)',
      'Direct booking integration',
      'Advanced analytics dashboard',
      'Weather widget',
      'Social media integration',
      'Priority support',
    ],
    cta: 'Start Featured Listing',
    ctaVariant: 'default' as const,
  },
  {
    name: 'Premium',
    price: 149,
    description: 'Maximum visibility and lead generation',
    popular: false,
    features: [
      'Everything in Featured',
      'Homepage placement',
      'Sponsored content opportunities',
      'Lead generation tools',
      'API access for bookings',
      'Custom landing page',
      'Dedicated account manager',
      'Phone support',
    ],
    cta: 'Go Premium',
    ctaVariant: 'default' as const,
  },
];

const testimonials = [
  {
    name: 'Jake Morrison',
    role: 'Owner, Blue Sky Skydiving',
    content:
      "Since joining SkyDrop, we've seen a 40% increase in bookings from traveling skydivers. The analytics help us understand our customers better.",
    location: 'California, USA',
  },
  {
    name: 'Maria Santos',
    role: 'Manager, Algarve Dropzone',
    content:
      'SkyDrop brings us international customers we never would have reached. The booking integration saves us hours of admin work.',
    location: 'Portugal',
  },
  {
    name: 'Tom Wilson',
    role: 'Chief Instructor, Skydive Alps',
    content:
      'The weather widget and detailed information help customers plan their visits better. Less cancellations, happier customers.',
    location: 'Switzerland',
  },
];

const stats = [
  { number: '500+', label: 'Dropzones Listed' },
  { number: '50K+', label: 'Monthly Visitors' },
  { number: '15K+', label: 'Active Skydivers' },
  { number: '25+', label: 'Countries Covered' },
];

export default function ForDropzonesPage() {
  const handleGetStarted = (planName: string) => {
    // Redirect to contact form or booking system
    window.location.href = `/contact?plan=${planName.toLowerCase()}`;
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white">
        <div className="max-w-7xl mx-auto px-4 py-20">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Get More Jumpers to Your Dropzone
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-blue-100 max-w-3xl mx-auto">
              Join 500+ dropzones using SkyDrop to attract skydivers worldwide.
              Increase bookings, reduce no-shows, and grow your business.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                className="bg-white text-blue-600 hover:bg-gray-100 px-8 py-4 text-lg"
                onClick={() => handleGetStarted('Featured')}
              >
                Start Free Trial
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-white text-white hover:bg-white hover:text-blue-600 px-8 py-4 text-lg"
                onClick={() =>
                  document
                    .getElementById('pricing')
                    ?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                View Pricing
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {stats.map((stat, index) => (
              <div key={index}>
                <div className="text-3xl md:text-4xl font-bold text-blue-600 mb-2">
                  {stat.number}
                </div>
                <div className="text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Benefits Section */}
      <div className="py-20">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Why Dropzones Choose SkyDrop
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              We help dropzones connect with the right customers at the right
              time
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
                <TrendingUp className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">
                Increase Visibility
              </h3>
              <p className="text-gray-600">
                Appear in search results when skydivers plan their trips. Get
                discovered by travelers, digital nomads, and local jumpers
                looking for their next adventure.
              </p>
            </div>

            <div className="text-center">
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
                <Users className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">
                Target Your Audience
              </h3>
              <p className="text-gray-600">
                Reach experienced skydivers, AFF students, tandem customers, and
                digital nomads. Our platform attracts the exact customers you
                want.
              </p>
            </div>

            <div className="text-center">
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
                <BarChart3 className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">
                Track Performance
              </h3>
              <p className="text-gray-600">
                See how many people view your listing, contact your dropzone,
                and book jumps. Understand your customers and optimize your
                marketing.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Pricing Section */}
      <div id="pricing" className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Simple, Transparent Pricing
            </h2>
            <p className="text-xl text-gray-600">
              Choose the plan that fits your dropzone's needs
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {plans.map((plan, index) => (
              <Card
                key={index}
                className={`relative ${plan.popular ? 'border-2 border-blue-500 shadow-xl' : 'border border-gray-200'}`}
              >
                {plan.popular && (
                  <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-blue-500 text-white px-4 py-1">
                    Most Popular
                  </Badge>
                )}
                <CardHeader className="text-center pb-4">
                  <CardTitle className="text-2xl font-bold">
                    {plan.name}
                  </CardTitle>
                  <CardDescription className="text-gray-600 mb-4">
                    {plan.description}
                  </CardDescription>
                  <div className="mb-4">
                    {plan.price === 0 ? (
                      <span className="text-4xl font-bold text-gray-900">
                        Free
                      </span>
                    ) : (
                      <>
                        <span className="text-4xl font-bold text-gray-900">
                          ${plan.price}
                        </span>
                        <span className="text-gray-500">/month</span>
                      </>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <ul className="space-y-3">
                    {plan.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-start gap-3">
                        <Check className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-700">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    onClick={() => handleGetStarted(plan.name)}
                    variant={plan.ctaVariant}
                    className="w-full py-3 text-lg"
                  >
                    {plan.cta}
                  </Button>
                  {plan.price > 0 && (
                    <p className="text-xs text-center text-gray-500">
                      30-day free trial • Cancel anytime
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Testimonials */}
      <div className="py-20">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Trusted by Dropzones Worldwide
            </h2>
            <p className="text-xl text-gray-600">
              See what dropzone owners are saying about SkyDrop
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="border border-gray-200">
                <CardContent className="p-6">
                  <div className="flex items-center gap-1 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className="h-4 w-4 fill-yellow-400 text-yellow-400"
                      />
                    ))}
                  </div>
                  <p className="text-gray-700 mb-4 italic">
                    "{testimonial.content}"
                  </p>
                  <div>
                    <p className="font-semibold text-gray-900">
                      {testimonial.name}
                    </p>
                    <p className="text-sm text-gray-600">{testimonial.role}</p>
                    <p className="text-sm text-blue-600">
                      {testimonial.location}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-20 bg-blue-600 text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to Grow Your Dropzone?
          </h2>
          <p className="text-xl mb-8 text-blue-100">
            Join hundreds of dropzones already using SkyDrop to attract more
            customers. Start your free trial today.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              className="bg-white text-blue-600 hover:bg-gray-100 px-8 py-4 text-lg"
              onClick={() => handleGetStarted('Featured')}
            >
              Start Free Trial
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-white text-white hover:bg-white hover:text-blue-600 px-8 py-4 text-lg"
              onClick={() => (window.location.href = '/contact')}
            >
              Contact Sales
            </Button>
          </div>
          <p className="text-sm text-blue-200 mt-4">
            No setup fees • 30-day free trial • Cancel anytime
          </p>
        </div>
      </div>
    </div>
  );
}
