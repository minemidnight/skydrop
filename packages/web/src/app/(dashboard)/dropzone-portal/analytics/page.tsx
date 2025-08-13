'use client';

import { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  BarChart3,
  TrendingUp,
  Users,
  Globe,
  Phone,
  Calendar,
  Download,
  Filter,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Mock data for charts
const generateMockData = (days: number) => {
  const data = [];
  const today = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);

    data.push({
      date: date.toISOString().split('T')[0],
      views: Math.floor(Math.random() * 100) + 20,
      clicks: Math.floor(Math.random() * 20) + 5,
      inquiries: Math.floor(Math.random() * 10) + 1,
    });
  }

  return data;
};

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState('30');
  const [loading, setLoading] = useState(false);

  const analyticsData = generateMockData(parseInt(dateRange));

  const totalViews = analyticsData.reduce((sum, day) => sum + day.views, 0);
  const totalClicks = analyticsData.reduce((sum, day) => sum + day.clicks, 0);
  const totalInquiries = analyticsData.reduce(
    (sum, day) => sum + day.inquiries,
    0
  );
  const conversionRate =
    totalViews > 0 ? ((totalInquiries / totalViews) * 100).toFixed(1) : '0';

  const trafficSources = [
    { source: 'Direct Search', visits: 45, percentage: 35 },
    { source: 'Map View', visits: 32, percentage: 25 },
    { source: 'Directory Browse', visits: 28, percentage: 22 },
    { source: 'External Links', visits: 15, percentage: 12 },
    { source: 'Social Media', visits: 8, percentage: 6 },
  ];

  const popularContent = [
    { page: 'Main Listing', views: 523 },
    { page: 'Pricing Section', views: 412 },
    { page: 'Photos Gallery', views: 389 },
    { page: 'Reviews', views: 234 },
    { page: 'Contact Info', views: 198 },
  ];

  const handleExport = () => {
    setLoading(true);
    // TODO: Implement CSV export
    setTimeout(() => {
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-600">
            Track your dropzone's performance and visitor engagement
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={handleExport} disabled={loading}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-6 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Views
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {totalViews.toLocaleString()}
            </div>
            <p className="text-xs text-green-600 mt-1">
              <TrendingUp className="h-3 w-3 inline mr-1" />
              +12% from previous period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Website Clicks
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {totalClicks.toLocaleString()}
            </div>
            <p className="text-xs text-green-600 mt-1">
              <TrendingUp className="h-3 w-3 inline mr-1" />
              +8% from previous period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Contact Inquiries
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {totalInquiries.toLocaleString()}
            </div>
            <p className="text-xs text-red-600 mt-1">
              <TrendingUp className="h-3 w-3 inline mr-1 rotate-180" />
              -5% from previous period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Conversion Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{conversionRate}%</div>
            <p className="text-xs text-gray-600 mt-1">
              Inquiries / Total Views
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Traffic Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Traffic Overview</CardTitle>
          <CardDescription>
            Daily views, clicks, and inquiries for the selected period
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg">
            <div className="text-center">
              <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600">
                Interactive chart would be displayed here
              </p>
              <p className="text-xs text-gray-500 mt-1">
                (Chart component to be implemented)
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Traffic Sources & Popular Content */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Traffic Sources */}
        <Card>
          <CardHeader>
            <CardTitle>Traffic Sources</CardTitle>
            <CardDescription>
              Where your visitors are coming from
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {trafficSources.map(source => (
                <div key={source.source}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium">{source.source}</span>
                    <span className="text-sm text-gray-600">
                      {source.visits} visits ({source.percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{ width: `${source.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Popular Content */}
        <Card>
          <CardHeader>
            <CardTitle>Popular Content</CardTitle>
            <CardDescription>
              Most viewed sections of your listing
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {popularContent.map((content, index) => (
                <div
                  key={content.page}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center">
                    <span className="text-sm font-medium text-gray-600 w-6">
                      {index + 1}.
                    </span>
                    <span className="text-sm font-medium ml-2">
                      {content.page}
                    </span>
                  </div>
                  <span className="text-sm text-gray-600">
                    {content.views} views
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Visitor Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Visitor Insights</CardTitle>
          <CardDescription>
            Understanding your audience demographics and behavior
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-3">
            <div>
              <h4 className="font-medium mb-3">Top Countries</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>United States</span>
                  <span className="text-gray-600">45%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Canada</span>
                  <span className="text-gray-600">18%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>United Kingdom</span>
                  <span className="text-gray-600">12%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Australia</span>
                  <span className="text-gray-600">8%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Other</span>
                  <span className="text-gray-600">17%</span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-3">Device Types</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Mobile</span>
                  <span className="text-gray-600">58%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Desktop</span>
                  <span className="text-gray-600">35%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Tablet</span>
                  <span className="text-gray-600">7%</span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-3">Peak Times</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Weekends</span>
                  <span className="text-gray-600">42%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Weekday Evenings</span>
                  <span className="text-gray-600">28%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Weekday Mornings</span>
                  <span className="text-gray-600">30%</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
