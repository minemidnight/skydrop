import { Suspense } from 'react';
import { PaywallGate } from '@/components/paywall/PaywallGate';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Globe,
  MapPin,
  Calendar,
  TrendingUp,
  Users,
  DollarSign,
} from 'lucide-react';

const guides = [
  {
    id: 'spain-digital-nomad',
    title: 'The Complete Guide to Skydiving in Spain for Digital Nomads',
    description:
      'Everything you need to know about skydiving in Spain while working remotely',
    author: 'Sarah Chen',
    readTime: '15 min read',
    icon: Globe,
    highlights: [
      'Best dropzones for digital nomads',
      'Visa requirements and residency',
      'Cost of living breakdown',
      'Internet speed at dropzones',
      'Seasonal weather patterns',
    ],
  },
  {
    id: 'new-zealand-adventure',
    title: "Skydiving New Zealand: A Jumper's Paradise",
    description:
      'Discover why New Zealand is considered one of the best skydiving destinations',
    author: 'Mike Rodriguez',
    readTime: '12 min read',
    icon: MapPin,
    highlights: [
      'Top 10 dropzones ranked',
      'Stunning scenery jumps',
      'AFF training programs',
      'Boogie calendar',
      'Local jump community',
    ],
  },
  {
    id: 'european-circuit',
    title: 'European Skydiving Circuit: 10 Must-Visit Dropzones',
    description:
      'Plan the ultimate European skydiving tour with our insider guide',
    author: 'Emma Thompson',
    readTime: '20 min read',
    icon: TrendingUp,
    highlights: [
      'Multi-country itinerary',
      'Transportation tips',
      'Language considerations',
      'Currency and costs',
      'Hidden gem dropzones',
    ],
  },
];

const freeGuides = [
  {
    id: 'first-tandem',
    title: 'Your First Tandem Jump: What to Expect',
    description: "A beginner's guide to tandem skydiving",
    author: 'SkyDrop Team',
    readTime: '8 min read',
    icon: Users,
    free: true,
  },
  {
    id: 'gear-basics',
    title: 'Skydiving Gear Basics for Beginners',
    description: 'Understanding the essential equipment',
    author: 'SkyDrop Team',
    readTime: '10 min read',
    icon: Calendar,
    free: true,
  },
];

export default function GuidesPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Premium Skydiving Guides
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            In-depth guides written by experienced skydivers to help you plan
            the perfect adventure
          </p>
        </div>

        {/* Free Guides Section */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Free Guides</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {freeGuides.map(guide => {
              const Icon = guide.icon;
              return (
                <Card
                  key={guide.id}
                  className="hover:shadow-lg transition-shadow cursor-pointer"
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-xl mb-2">
                          {guide.title}
                        </CardTitle>
                        <CardDescription>{guide.description}</CardDescription>
                      </div>
                      <div className="ml-4 p-2 bg-green-100 rounded-lg">
                        <Icon className="h-6 w-6 text-green-600" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between text-sm text-gray-600">
                      <span>By {guide.author}</span>
                      <span>{guide.readTime}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Premium Guides Section */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Premium Guides
          </h2>

          <PaywallGate feature="guides" showPreview={true} softLimit={1}>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {guides.map(guide => {
                const Icon = guide.icon;
                return (
                  <Card
                    key={guide.id}
                    className="hover:shadow-lg transition-shadow cursor-pointer"
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between mb-4">
                        <div className="p-3 bg-blue-100 rounded-lg">
                          <Icon className="h-8 w-8 text-blue-600" />
                        </div>
                        <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                          PREMIUM
                        </span>
                      </div>
                      <CardTitle className="text-xl mb-2">
                        {guide.title}
                      </CardTitle>
                      <CardDescription className="mb-4">
                        {guide.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 mb-4">
                        {guide.highlights.map((highlight, index) => (
                          <div
                            key={index}
                            className="flex items-center text-sm text-gray-600"
                          >
                            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2" />
                            {highlight}
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-sm text-gray-600 pt-4 border-t">
                        <span>By {guide.author}</span>
                        <span>{guide.readTime}</span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </PaywallGate>
        </div>
      </div>
    </div>
  );
}
