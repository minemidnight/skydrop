import { Suspense } from 'react';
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
  Globe,
  Calculator,
  Calendar,
  MapPin,
  Cloud,
} from 'lucide-react';
import { PricingTable } from '@/components/paywall/PricingTable';
import { getCurrentUser } from '@/lib/session';
import { SubscriptionService } from '@/lib/subscription';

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

export default async function SubscribePage() {
  const user = await getCurrentUser();
  const subscription = user
    ? await SubscriptionService.getUserSubscription(user.id)
    : null;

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
        <div className="mb-16">
          <PricingTable
            type="user"
            currentPlan={subscription?.plan || undefined}
          />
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
