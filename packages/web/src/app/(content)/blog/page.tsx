import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Calendar,
  Clock,
  User,
  TrendingUp,
  Globe,
  Plane,
  Users,
  DollarSign,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import { PaywallGate } from '@/components/paywall/PaywallGate';

// Mock blog posts data
const blogPosts = [
  {
    id: 'spain-digital-nomad-guide',
    title: 'The Complete Guide to Skydiving in Spain for Digital Nomads',
    excerpt:
      'Discover the best dropzones in Spain, visa requirements, cost of living, and everything you need to work remotely while pursuing your skydiving passion.',
    author: 'Sarah Chen',
    date: '2024-01-15',
    readTime: '15 min read',
    category: 'Destination Guides',
    tags: ['Spain', 'Digital Nomad', 'Europe'],
    image: '/blog/spain-guide.jpg',
    premium: true,
    featured: true,
  },
  {
    id: 'new-zealand-skydiving-paradise',
    title: "Skydiving New Zealand: A Jumper's Paradise",
    excerpt:
      'From Queenstown to Auckland, explore why New Zealand is considered one of the best skydiving destinations in the world.',
    author: 'Mike Rodriguez',
    date: '2024-01-12',
    readTime: '12 min read',
    category: 'Destination Guides',
    tags: ['New Zealand', 'Adventure', 'Scenic Jumps'],
    image: '/blog/new-zealand.jpg',
    premium: true,
  },
  {
    id: 'european-circuit-dropzones',
    title: 'European Skydiving Circuit: 10 Must-Visit Dropzones',
    excerpt:
      'Plan the ultimate European skydiving tour with our comprehensive guide to the best dropzones across the continent.',
    author: 'Emma Thompson',
    date: '2024-01-10',
    readTime: '20 min read',
    category: 'Trip Planning',
    tags: ['Europe', 'Multi-Country', 'Circuit'],
    image: '/blog/europe-circuit.jpg',
    premium: true,
  },
  {
    id: 'understanding-aff-training',
    title: "Understanding AFF: Complete Beginner's Guide",
    excerpt:
      'Everything you need to know about Accelerated Freefall training, from ground school to your A-license.',
    author: 'SkyDrop Team',
    date: '2024-01-08',
    readTime: '10 min read',
    category: 'Technical Education',
    tags: ['AFF', 'Training', 'Beginners'],
    image: '/blog/aff-training.jpg',
    premium: false,
  },
  {
    id: 'dropzone-marketing-digital-age',
    title: 'Dropzone Marketing in the Digital Age',
    excerpt:
      'How modern dropzones are leveraging digital marketing to attract new jumpers and build thriving communities.',
    author: 'John Davis',
    date: '2024-01-05',
    readTime: '8 min read',
    category: 'Industry Insights',
    tags: ['Business', 'Marketing', 'Dropzones'],
    image: '/blog/marketing.jpg',
    premium: true,
  },
  {
    id: 'first-tandem-jump-guide',
    title: 'Your First Tandem Jump: What to Expect',
    excerpt:
      'A comprehensive guide for first-time skydivers covering everything from booking to landing.',
    author: 'SkyDrop Team',
    date: '2024-01-03',
    readTime: '8 min read',
    category: 'Beginner Guides',
    tags: ['Tandem', 'First Jump', 'Beginners'],
    image: '/blog/first-tandem.jpg',
    premium: false,
  },
];

const categories = [
  { name: 'All Posts', count: blogPosts.length },
  { name: 'Destination Guides', count: 3 },
  { name: 'Technical Education', count: 2 },
  { name: 'Trip Planning', count: 1 },
  { name: 'Industry Insights', count: 1 },
  { name: 'Beginner Guides', count: 2 },
];

export default function BlogPage() {
  const featuredPost = blogPosts.find(post => post.featured);
  const recentPosts = blogPosts.filter(post => !post.featured);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              SkyDrop Blog
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Expert guides, destination insights, and industry news for
              skydivers worldwide
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Featured Post */}
        {featuredPost && (
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Featured Article
            </h2>
            <Card className="overflow-hidden hover:shadow-xl transition-shadow">
              <div className="md:flex">
                <div className="md:w-2/5 bg-gradient-to-br from-blue-500 to-indigo-600 p-8 flex items-center justify-center">
                  <Globe className="h-32 w-32 text-white opacity-20" />
                </div>
                <div className="md:w-3/5 p-8">
                  <div className="flex items-center gap-2 mb-4">
                    <Badge variant="default">Featured</Badge>
                    {featuredPost.premium && (
                      <Badge
                        variant="secondary"
                        className="bg-amber-100 text-amber-800"
                      >
                        Premium
                      </Badge>
                    )}
                    <Badge variant="outline">{featuredPost.category}</Badge>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">
                    {featuredPost.title}
                  </h3>
                  <p className="text-gray-600 mb-4">{featuredPost.excerpt}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        {featuredPost.author}
                      </span>
                      <span className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {new Date(featuredPost.date).toLocaleDateString()}
                      </span>
                      <span className="flex items-center">
                        <Clock className="h-4 w-4 mr-1" />
                        {featuredPost.readTime}
                      </span>
                    </div>
                    <Button asChild>
                      <Link href={`/blog/${featuredPost.id}`}>
                        Read More
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-3">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Recent Articles
            </h2>

            <div className="grid gap-6">
              {recentPosts.map(post => (
                <Card
                  key={post.id}
                  className="hover:shadow-lg transition-shadow"
                >
                  <CardHeader>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{post.category}</Badge>
                        {post.premium && (
                          <Badge
                            variant="secondary"
                            className="bg-amber-100 text-amber-800"
                          >
                            Premium
                          </Badge>
                        )}
                      </div>
                      <span className="text-sm text-gray-500">
                        {post.readTime}
                      </span>
                    </div>
                    <CardTitle className="text-xl">
                      <Link
                        href={`/blog/${post.id}`}
                        className="hover:text-blue-600"
                      >
                        {post.title}
                      </Link>
                    </CardTitle>
                    <CardDescription className="text-base">
                      {post.excerpt}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center">
                          <User className="h-4 w-4 mr-1" />
                          {post.author}
                        </span>
                        <span className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          {new Date(post.date).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        {post.tags.map(tag => (
                          <span key={tag} className="text-xs text-gray-500">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Load More */}
            <div className="mt-8 text-center">
              <Button variant="outline" size="lg">
                Load More Articles
              </Button>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Categories */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Categories</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {categories.map(category => (
                  <Link
                    key={category.name}
                    href={`/blog?category=${encodeURIComponent(category.name)}`}
                    className="flex items-center justify-between py-2 px-3 rounded-md hover:bg-gray-100 transition-colors"
                  >
                    <span className="text-sm font-medium">{category.name}</span>
                    <span className="text-xs text-gray-500 bg-gray-200 px-2 py-1 rounded-full">
                      {category.count}
                    </span>
                  </Link>
                ))}
              </CardContent>
            </Card>

            {/* Newsletter Signup */}
            <Card className="bg-blue-50 border-blue-200">
              <CardHeader>
                <CardTitle className="text-lg">Stay Updated</CardTitle>
                <CardDescription>
                  Get the latest articles and guides delivered to your inbox
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form className="space-y-3">
                  <input
                    type="email"
                    placeholder="Enter your email"
                    className="w-full px-3 py-2 border rounded-md"
                  />
                  <Button className="w-full">Subscribe</Button>
                </form>
                <p className="text-xs text-gray-600 mt-3">
                  Join 5,000+ skydivers getting weekly updates
                </p>
              </CardContent>
            </Card>

            {/* Popular Tags */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Popular Tags</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Europe',
                    'Digital Nomad',
                    'AFF',
                    'Tandem',
                    'Training',
                    'Spain',
                    'New Zealand',
                  ].map(tag => (
                    <Link
                      key={tag}
                      href={`/blog?tag=${encodeURIComponent(tag)}`}
                      className="px-3 py-1 bg-gray-100 text-sm rounded-full hover:bg-gray-200 transition-colors"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Premium CTA */}
            <PaywallGate feature="guides" showPreview={false}>
              <div />
            </PaywallGate>
          </div>
        </div>
      </div>
    </div>
  );
}
