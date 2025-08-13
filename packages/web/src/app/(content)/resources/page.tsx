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
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Calculator,
  FileText,
  Calendar,
  Download,
  CheckCircle,
  Globe,
  Plane,
  DollarSign,
  BookOpen,
  Users,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';

const resources = [
  {
    id: 'skydiving-budget-calculator',
    title: 'Skydiving Budget Calculator',
    description:
      'Calculate the total cost of your skydiving trip including jumps, accommodation, and travel',
    icon: Calculator,
    type: 'calculator',
    category: 'Planning Tools',
    conversionGoal: 'email',
    cta: 'Use Calculator',
  },
  {
    id: 'digital-nomad-calendar-2025',
    title: 'Digital Nomad Skydiving Calendar 2025',
    description:
      'Best seasons and locations for nomad skydivers with weather data and visa requirements',
    icon: Calendar,
    type: 'pdf',
    category: 'Guides',
    conversionGoal: 'premium',
    fileSize: '2.4 MB',
    cta: 'Download PDF',
  },
  {
    id: 'dropzone-marketing-toolkit',
    title: 'Dropzone Marketing Toolkit',
    description:
      'Complete marketing guide for dropzone owners with templates and strategies',
    icon: TrendingUp,
    type: 'pdf',
    category: 'Business Resources',
    conversionGoal: 'b2b',
    fileSize: '5.1 MB',
    cta: 'Get Toolkit',
  },
  {
    id: 'aff-progression-checklist',
    title: 'AFF Progression Checklist',
    description:
      'Track your progress from first jump to A-license with this comprehensive checklist',
    icon: CheckCircle,
    type: 'pdf',
    category: 'Training',
    conversionGoal: 'email',
    fileSize: '1.2 MB',
    cta: 'Download Checklist',
  },
  {
    id: 'worldwide-dropzone-comparison',
    title: 'Worldwide Dropzone Price Comparison',
    description:
      'Compare jump prices, facilities, and aircraft across 500+ dropzones globally',
    icon: Globe,
    type: 'spreadsheet',
    category: 'Data & Analytics',
    conversionGoal: 'premium',
    fileSize: '3.8 MB',
    cta: 'Access Spreadsheet',
  },
  {
    id: 'skydiving-gear-buyers-guide',
    title: "Skydiving Gear Buyer's Guide 2024",
    description:
      'Everything you need to know about buying your first rig, canopy sizing, and gear selection',
    icon: BookOpen,
    type: 'pdf',
    category: 'Guides',
    conversionGoal: 'email',
    fileSize: '4.2 MB',
    cta: 'Download Guide',
  },
];

const categories = [
  { name: 'All Resources', count: resources.length },
  { name: 'Planning Tools', count: 1 },
  { name: 'Guides', count: 3 },
  { name: 'Business Resources', count: 1 },
  { name: 'Training', count: 1 },
  { name: 'Data & Analytics', count: 1 },
];

export default function ResourcesPage() {
  const [selectedCategory, setSelectedCategory] = useState('All Resources');
  const [email, setEmail] = useState('');
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [selectedResource, setSelectedResource] = useState<
    (typeof resources)[0] | null
  >(null);

  const filteredResources =
    selectedCategory === 'All Resources'
      ? resources
      : resources.filter(r => r.category === selectedCategory);

  const handleResourceClick = (resource: (typeof resources)[0]) => {
    if (resource.conversionGoal === 'email') {
      setSelectedResource(resource);
      setShowEmailModal(true);
    } else if (resource.conversionGoal === 'premium') {
      window.location.href =
        '/subscribe?source=resource&resource=' + resource.id;
    } else if (resource.conversionGoal === 'b2b') {
      window.location.href =
        '/for-dropzones?source=resource&resource=' + resource.id;
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !selectedResource) return;

    try {
      // TODO: Implement email capture API
      await new Promise(resolve => setTimeout(resolve, 1000));

      toast.success('Check your email for the download link!');
      setShowEmailModal(false);
      setEmail('');

      // Track conversion
      console.log('Lead captured:', { email, resource: selectedResource.id });
    } catch (error) {
      toast.error('Something went wrong. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Free Resources & Tools
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Calculators, guides, and tools to help you plan the perfect
              skydiving adventure
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Categories</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {categories.map(category => (
                  <button
                    key={category.name}
                    onClick={() => setSelectedCategory(category.name)}
                    className={`w-full flex items-center justify-between py-2 px-3 rounded-md transition-colors ${
                      selectedCategory === category.name
                        ? 'bg-blue-100 text-blue-700'
                        : 'hover:bg-gray-100'
                    }`}
                  >
                    <span className="text-sm font-medium">{category.name}</span>
                    <span className="text-xs bg-gray-200 px-2 py-1 rounded-full">
                      {category.count}
                    </span>
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card className="mt-6 bg-blue-50 border-blue-200">
              <CardHeader>
                <CardTitle className="text-lg">Pro Tip</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-700">
                  Many of our premium resources are included with a SkyDrop Pro
                  subscription.
                </p>
                <Button className="w-full mt-4" asChild>
                  <a href="/subscribe">View Plans</a>
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <div className="grid md:grid-cols-2 gap-6">
              {filteredResources.map(resource => {
                const Icon = resource.icon;
                return (
                  <Card
                    key={resource.id}
                    className="hover:shadow-lg transition-shadow"
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="p-3 bg-blue-100 rounded-lg">
                          <Icon className="h-6 w-6 text-blue-600" />
                        </div>
                        <Badge variant="outline">{resource.category}</Badge>
                      </div>
                      <CardTitle className="text-xl mt-4">
                        {resource.title}
                      </CardTitle>
                      <CardDescription>{resource.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-sm text-gray-600">
                          {resource.type === 'calculator'
                            ? 'Interactive Tool'
                            : `${resource.type.toUpperCase()} • ${resource.fileSize}`}
                        </span>
                      </div>
                      <Button
                        className="w-full"
                        onClick={() => handleResourceClick(resource)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        {resource.cta}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Bottom CTA */}
            <Card className="mt-8 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
              <CardContent className="pt-6">
                <div className="text-center">
                  <Users className="h-12 w-12 text-blue-600 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">
                    Join 10,000+ Skydivers
                  </h3>
                  <p className="text-gray-600 mb-4">
                    Get exclusive resources, guides, and tools delivered to your
                    inbox weekly
                  </p>
                  <form className="max-w-md mx-auto flex gap-3">
                    <Input
                      type="email"
                      placeholder="Enter your email"
                      className="flex-1"
                    />
                    <Button type="submit">Subscribe</Button>
                  </form>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Email Capture Modal */}
      {showEmailModal && selectedResource && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="max-w-md w-full">
            <CardHeader>
              <CardTitle>Get Your Free Resource</CardTitle>
              <CardDescription>
                Enter your email to receive "{selectedResource.title}" instantly
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                <Input
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  autoFocus
                />
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowEmailModal(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1">
                    Send Resource
                  </Button>
                </div>
              </form>
              <p className="text-xs text-gray-500 mt-4 text-center">
                We'll also send you weekly skydiving tips and guides
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
