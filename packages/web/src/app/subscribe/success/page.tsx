import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  CheckCircle,
  ArrowRight,
  Sparkles,
  Book,
  Calculator,
  Globe,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/session';
import { SubscriptionService } from '@/lib/subscription';

export default async function SubscribeSuccessPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/api/auth/login');
  }

  const subscription = await SubscriptionService.getUserSubscription(user.id);

  if (!subscription || subscription.status !== 'ACTIVE') {
    redirect('/subscribe');
  }

  const nextSteps = [
    {
      icon: Book,
      title: 'Explore Premium Guides',
      description: 'Access our complete library of in-depth skydiving guides',
      href: '/guides',
    },
    {
      icon: Calculator,
      title: 'Check Dropzone Pricing',
      description: 'View detailed pricing data for dropzones worldwide',
      href: '/directory',
    },
    {
      icon: Globe,
      title: 'Plan Your Next Trip',
      description: 'Use our trip planning tools to organize your adventure',
      href: '/trip-planner',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
      <div className="max-w-4xl mx-auto px-4 py-16">
        {/* Success Message */}
        <div className="text-center mb-12">
          <div className="mx-auto mb-6 h-20 w-20 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle className="h-12 w-12 text-green-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Welcome to SkyDrop{' '}
            {subscription.plan === 'PLANNER' ? 'Trip Planner' : 'Pro'}!
          </h1>
          <p className="text-xl text-gray-600">
            Your subscription is now active. Let's get you started!
          </p>
        </div>

        {/* Subscription Details */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Sparkles className="h-5 w-5 mr-2 text-blue-600" />
              Your Subscription
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Plan</p>
                <p className="font-semibold">
                  {subscription.plan === 'PLANNER' ? 'Trip Planner' : 'Pro'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <p className="font-semibold text-green-600">Active</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Started</p>
                <p className="font-semibold">
                  {new Date(
                    subscription.currentPeriodStart || subscription.createdAt
                  ).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Next billing date</p>
                <p className="font-semibold">
                  {subscription.currentPeriodEnd
                    ? new Date(
                        subscription.currentPeriodEnd
                      ).toLocaleDateString()
                    : 'End of trial period'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Next Steps */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            What would you like to do first?
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {nextSteps.map(step => {
              const Icon = step.icon;
              return (
                <Card
                  key={step.title}
                  className="hover:shadow-lg transition-shadow"
                >
                  <CardHeader>
                    <div className="mb-4 h-12 w-12 rounded-lg bg-blue-100 flex items-center justify-center">
                      <Icon className="h-6 w-6 text-blue-600" />
                    </div>
                    <CardTitle className="text-lg">{step.title}</CardTitle>
                    <CardDescription>{step.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button asChild className="w-full">
                      <a href={step.href}>
                        Get Started
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </a>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Additional Info */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <h3 className="font-semibold text-gray-900 mb-2">
              Need help getting started?
            </h3>
            <p className="text-gray-600 mb-4">
              Check out our quick start guide or reach out to our support team
              if you have any questions.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button asChild variant="outline">
                <a href="/help">View Help Center</a>
              </Button>
              <Button asChild variant="outline">
                <a href="/profile">Manage Subscription</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
