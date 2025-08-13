import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { prisma } from '@/server/db';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Eye,
  Users,
  Phone,
  Globe,
  TrendingUp,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle,
} from 'lucide-react';

async function getDropzoneAnalytics(listingId: string) {
  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(today.getDate() - 30);

  const analytics = await prisma.listingAnalytics.findMany({
    where: {
      listingId,
      date: {
        gte: thirtyDaysAgo,
        lte: today,
      },
    },
    orderBy: { date: 'asc' },
  });

  const totalViews = analytics.reduce((sum, day) => sum + day.views, 0);
  const totalClicks = analytics.reduce((sum, day) => sum + day.clicks, 0);
  const totalInquiries = analytics.reduce((sum, day) => sum + day.inquiries, 0);

  // Calculate trend (compare last 15 days to previous 15 days)
  const midPoint = Math.floor(analytics.length / 2);
  const firstHalf = analytics.slice(0, midPoint);
  const secondHalf = analytics.slice(midPoint);

  const firstHalfViews = firstHalf.reduce((sum, day) => sum + day.views, 0);
  const secondHalfViews = secondHalf.reduce((sum, day) => sum + day.views, 0);

  const trend =
    firstHalfViews > 0
      ? ((secondHalfViews - firstHalfViews) / firstHalfViews) * 100
      : 0;

  return {
    totalViews,
    totalClicks,
    totalInquiries,
    trend,
    dailyData: analytics,
  };
}

export default async function DropzonePortalPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/api/auth/login?returnTo=/dropzone-portal');
  }

  const dropzoneListing = await prisma.dropzoneListing.findFirst({
    where: { ownerId: user.id },
    include: { dropzone: true },
  });

  if (!dropzoneListing) {
    redirect('/submit?type=claim');
  }

  const analytics = await getDropzoneAnalytics(dropzoneListing.id);

  const stats = [
    {
      title: 'Page Views',
      value: analytics.totalViews.toLocaleString(),
      change: analytics.trend,
      icon: Eye,
      description: 'Last 30 days',
    },
    {
      title: 'Website Clicks',
      value: analytics.totalClicks.toLocaleString(),
      change: 12,
      icon: Globe,
      description: 'External link clicks',
    },
    {
      title: 'Contact Inquiries',
      value: analytics.totalInquiries.toLocaleString(),
      change: -5,
      icon: Phone,
      description: 'Phone & email clicks',
    },
    {
      title: 'Conversion Rate',
      value:
        analytics.totalViews > 0
          ? `${((analytics.totalInquiries / analytics.totalViews) * 100).toFixed(1)}%`
          : '0%',
      change: 8,
      icon: TrendingUp,
      description: 'Inquiries / Views',
    },
  ];

  const quickActions = [
    {
      label: 'Update Pricing',
      href: '/dropzone-portal/listing#pricing',
      icon: TrendingUp,
    },
    { label: 'Add Photos', href: '/dropzone-portal/photos', icon: Globe },
    {
      label: 'Create Event',
      href: '/dropzone-portal/events/new',
      icon: Calendar,
    },
    { label: 'View Leads', href: '/dropzone-portal/leads', icon: Users },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">
          Welcome back! Here's how your dropzone is performing.
        </p>
      </div>

      {/* Plan Status */}
      {dropzoneListing.plan === 'BASIC' && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-amber-900">
                    Upgrade to unlock more features
                  </h3>
                  <p className="text-sm text-amber-700 mt-1">
                    Get priority placement, advanced analytics, and lead
                    generation tools.
                  </p>
                </div>
              </div>
              <Button size="sm" asChild>
                <a href="/dropzone-portal/subscription">Upgrade Now</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {stats.map(stat => {
          const Icon = stat.icon;
          const isPositive = stat.change >= 0;

          return (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <Icon className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <div className="flex items-center mt-2">
                  {isPositive ? (
                    <ArrowUpRight className="h-4 w-4 text-green-600" />
                  ) : (
                    <ArrowDownRight className="h-4 w-4 text-red-600" />
                  )}
                  <span
                    className={`text-sm ml-1 ${
                      isPositive ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {Math.abs(stat.change)}%
                  </span>
                  <span className="text-sm text-gray-600 ml-2">
                    {stat.description}
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common tasks to manage your dropzone listing
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {quickActions.map(action => {
              const Icon = action.icon;
              return (
                <Button
                  key={action.label}
                  variant="outline"
                  className="h-auto flex-col py-4"
                  asChild
                >
                  <a href={action.href}>
                    <Icon className="h-5 w-5 mb-2" />
                    <span className="text-sm">{action.label}</span>
                  </a>
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>
            Latest interactions with your dropzone listing
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="h-2 w-2 bg-green-500 rounded-full" />
                <div>
                  <p className="text-sm font-medium">New inquiry received</p>
                  <p className="text-xs text-gray-600">
                    John Smith asked about tandem pricing
                  </p>
                </div>
              </div>
              <span className="text-xs text-gray-500">2 hours ago</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="h-2 w-2 bg-blue-500 rounded-full" />
                <div>
                  <p className="text-sm font-medium">Website click</p>
                  <p className="text-xs text-gray-600">
                    Visitor clicked through to your website
                  </p>
                </div>
              </div>
              <span className="text-xs text-gray-500">5 hours ago</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="h-2 w-2 bg-purple-500 rounded-full" />
                <div>
                  <p className="text-sm font-medium">New review</p>
                  <p className="text-xs text-gray-600">
                    Sarah left a 5-star review
                  </p>
                </div>
              </div>
              <span className="text-xs text-gray-500">1 day ago</span>
            </div>
          </div>

          <Button variant="outline" className="w-full mt-4" asChild>
            <a href="/dropzone-portal/analytics">View All Activity</a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
