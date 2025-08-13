'use client';

import { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { PricingTable } from '@/components/paywall/PricingTable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  CreditCard,
  Calendar,
  TrendingUp,
  Users,
  BarChart3,
  Globe,
  Mail,
  Phone,
  CheckCircle,
  XCircle,
  AlertCircle,
} from 'lucide-react';

const planFeatures = {
  BASIC: [
    { feature: 'Standard directory listing', included: true },
    { feature: 'Basic contact information', included: true },
    { feature: 'Photo gallery (5 photos)', included: true },
    { feature: 'User reviews display', included: true },
    { feature: 'Basic page views analytics', included: true },
    { feature: 'Priority in search results', included: false },
    { feature: 'Advanced analytics dashboard', included: false },
    { feature: 'Lead generation tools', included: false },
    { feature: 'Direct booking integration', included: false },
    { feature: 'Homepage featured placement', included: false },
  ],
  FEATURED: [
    { feature: 'Standard directory listing', included: true },
    { feature: 'Basic contact information', included: true },
    { feature: 'Photo gallery (20 photos)', included: true },
    { feature: 'User reviews display', included: true },
    { feature: 'Basic page views analytics', included: true },
    { feature: 'Priority in search results', included: true },
    { feature: 'Advanced analytics dashboard', included: true },
    { feature: 'Lead generation tools', included: true },
    { feature: 'Direct booking integration', included: true },
    { feature: 'Homepage featured placement', included: false },
  ],
  PREMIUM: [
    { feature: 'Standard directory listing', included: true },
    { feature: 'Basic contact information', included: true },
    { feature: 'Photo gallery (unlimited)', included: true },
    { feature: 'User reviews display', included: true },
    { feature: 'Basic page views analytics', included: true },
    { feature: 'Priority in search results', included: true },
    { feature: 'Advanced analytics dashboard', included: true },
    { feature: 'Lead generation tools', included: true },
    { feature: 'Direct booking integration', included: true },
    { feature: 'Homepage featured placement', included: true },
  ],
};

export default function DropzoneSubscriptionPage() {
  const [currentPlan] = useState('BASIC'); // This would come from the database
  const [billingHistory] = useState([
    { date: '2024-01-01', amount: 49, status: 'paid', invoice: 'INV-001' },
    { date: '2023-12-01', amount: 49, status: 'paid', invoice: 'INV-002' },
  ]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Subscription & Billing
        </h1>
        <p className="text-gray-600">
          Manage your dropzone listing plan and billing
        </p>
      </div>

      {/* Current Plan */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Current Plan</CardTitle>
              <CardDescription>
                You are currently on the {currentPlan} plan
              </CardDescription>
            </div>
            <Badge variant={currentPlan === 'BASIC' ? 'secondary' : 'default'}>
              {currentPlan}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {currentPlan === 'BASIC' ? (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <div className="flex items-start">
                <AlertCircle className="h-5 w-5 text-amber-600 mr-2 mt-0.5" />
                <div>
                  <h4 className="font-medium text-amber-900">
                    Upgrade to unlock more features
                  </h4>
                  <p className="text-sm text-amber-700 mt-1">
                    Get priority placement, advanced analytics, and tools to
                    grow your business.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Monthly price</p>
                <p className="font-semibold">
                  ${currentPlan === 'FEATURED' ? '49' : '149'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Next billing date</p>
                <p className="font-semibold">February 1, 2024</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Feature Comparison */}
      <Card>
        <CardHeader>
          <CardTitle>Features by Plan</CardTitle>
          <CardDescription>
            Compare what's included in each plan
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {planFeatures[currentPlan as keyof typeof planFeatures].map(
              item => (
                <div
                  key={item.feature}
                  className="flex items-center justify-between"
                >
                  <span className="text-sm">{item.feature}</span>
                  {item.included ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-gray-300" />
                  )}
                </div>
              )
            )}
          </div>
        </CardContent>
      </Card>

      {/* Pricing Plans */}
      <div>
        <h2 className="text-xl font-semibold mb-6">Available Plans</h2>
        <PricingTable type="dropzone" currentPlan={currentPlan} />
      </div>

      {/* Billing History */}
      {currentPlan !== 'BASIC' && (
        <Card>
          <CardHeader>
            <CardTitle>Billing History</CardTitle>
            <CardDescription>Your recent payments and invoices</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {billingHistory.map(payment => (
                <div
                  key={payment.invoice}
                  className="flex items-center justify-between py-3 border-b last:border-0"
                >
                  <div>
                    <p className="font-medium">
                      ${payment.amount} -{' '}
                      {new Date(payment.date).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-gray-600">
                      Invoice #{payment.invoice}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-green-600">
                      {payment.status}
                    </Badge>
                    <Button variant="ghost" size="sm">
                      Download
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Benefits */}
      <Card>
        <CardHeader>
          <CardTitle>Why Upgrade?</CardTitle>
          <CardDescription>
            Benefits of premium dropzone listings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-start space-x-3">
              <TrendingUp className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-medium">Increased Visibility</h4>
                <p className="text-sm text-gray-600">
                  Priority placement in search results and featured sections
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <Users className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-medium">More Leads</h4>
                <p className="text-sm text-gray-600">
                  Lead capture forms and direct booking integration
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <BarChart3 className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-medium">Advanced Analytics</h4>
                <p className="text-sm text-gray-600">
                  Detailed insights into visitor behavior and conversion
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <Globe className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-medium">Marketing Tools</h4>
                <p className="text-sm text-gray-600">
                  Promote events, special offers, and seasonal programs
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
