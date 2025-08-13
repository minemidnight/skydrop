import { notFound } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PaywallGate } from '@/components/paywall/PaywallGate';
import {
  Calendar,
  Clock,
  User,
  Share2,
  Bookmark,
  ChevronLeft,
  Twitter,
  Facebook,
  Linkedin,
  Link as LinkIcon,
} from 'lucide-react';
import Link from 'next/link';

// Mock blog post data
const blogPosts = {
  'spain-digital-nomad-guide': {
    id: 'spain-digital-nomad-guide',
    title: 'The Complete Guide to Skydiving in Spain for Digital Nomads',
    author: 'Sarah Chen',
    date: '2024-01-15',
    readTime: '15 min read',
    category: 'Destination Guides',
    tags: ['Spain', 'Digital Nomad', 'Europe'],
    premium: true,
    content: `
      <h2>Introduction</h2>
      <p>Spain has emerged as one of the top destinations for digital nomads who are passionate about skydiving. With over 30 dropzones scattered across the country, year-round jumping weather, and an affordable cost of living, it's no wonder that skydivers from around the world are making Spain their temporary (or permanent) home.</p>
      
      <h2>Best Dropzones for Digital Nomads</h2>
      <h3>1. Skydive Empuriabrava</h3>
      <p>Located on the Costa Brava, Empuriabrava is Europe's largest skydiving center. With multiple aircraft, a wind tunnel, and a vibrant international community, it's the perfect base for digital nomad skydivers.</p>
      
      <ul>
        <li><strong>Internet Speed:</strong> 100+ Mbps fiber available</li>
        <li><strong>Accommodation:</strong> €400-800/month for apartments</li>
        <li><strong>Jump Prices:</strong> €22-28 for licensed jumpers</li>
        <li><strong>Best Season:</strong> Year-round, but spring/fall are ideal</li>
      </ul>

      <h3>2. Skydive Spain (Seville)</h3>
      <p>Perfect for those who prefer warmer weather year-round. Seville offers a more authentic Spanish experience with lower costs and excellent jumping conditions.</p>
      
      <h2>Visa Requirements for Digital Nomads</h2>
      <p>Spain recently introduced a Digital Nomad Visa that allows remote workers to stay for up to 5 years. Requirements include:</p>
      <ul>
        <li>Proof of remote employment or freelance work</li>
        <li>Minimum income of €2,520/month</li>
        <li>Health insurance coverage</li>
        <li>Clean criminal record</li>
      </ul>

      <h2>Cost of Living Breakdown</h2>
      <table>
        <thead>
          <tr>
            <th>Expense</th>
            <th>Barcelona</th>
            <th>Seville</th>
            <th>Small Towns</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Rent (1BR)</td>
            <td>€900-1,500</td>
            <td>€600-900</td>
            <td>€400-600</td>
          </tr>
          <tr>
            <td>Food</td>
            <td>€300-400</td>
            <td>€250-350</td>
            <td>€200-300</td>
          </tr>
          <tr>
            <td>Transport</td>
            <td>€50-100</td>
            <td>€40-60</td>
            <td>€30-50</td>
          </tr>
          <tr>
            <td>Skydiving (10 jumps)</td>
            <td>€250-300</td>
            <td>€220-280</td>
            <td>€200-250</td>
          </tr>
        </tbody>
      </table>

      <h2>Working While Jumping</h2>
      <p>Most Spanish dropzones have excellent facilities for remote work:</p>
      <ul>
        <li>Dedicated WiFi areas with strong connections</li>
        <li>Quiet spaces for video calls</li>
        <li>Flexible jumping schedules to accommodate work</li>
        <li>Community of other digital nomad jumpers</li>
      </ul>

      <h2>Conclusion</h2>
      <p>Spain offers the perfect combination of great weather, affordable living, excellent dropzones, and now with the Digital Nomad Visa, a legal framework for long-term stays. Whether you're looking to improve your skills, enjoy year-round jumping, or simply live the dream of working remotely while pursuing your passion, Spain should be at the top of your list.</p>
    `,
    relatedPosts: [
      'european-circuit-dropzones',
      'digital-nomad-skydiving-gear',
      'barcelona-dropzone-guide',
    ],
  },
  'first-tandem-jump-guide': {
    id: 'first-tandem-jump-guide',
    title: 'Your First Tandem Jump: What to Expect',
    author: 'SkyDrop Team',
    date: '2024-01-03',
    readTime: '8 min read',
    category: 'Beginner Guides',
    tags: ['Tandem', 'First Jump', 'Beginners'],
    premium: false,
    content: `
      <h2>The Excitement Begins</h2>
      <p>Congratulations on deciding to make your first tandem skydive! This comprehensive guide will walk you through everything you need to know, from booking your jump to landing safely back on the ground.</p>
      
      <h2>Before Your Jump</h2>
      <h3>Booking Your Tandem</h3>
      <p>When booking your first tandem jump, consider these factors:</p>
      <ul>
        <li><strong>Weather:</strong> Book for early in your trip in case of weather delays</li>
        <li><strong>Time of day:</strong> Morning jumps often have calmer conditions</li>
        <li><strong>Dropzone reputation:</strong> Check reviews and safety records</li>
        <li><strong>Video/photo packages:</strong> Decide if you want to capture the moment</li>
      </ul>

      <h2>What to Wear</h2>
      <ul>
        <li>Comfortable, weather-appropriate clothing</li>
        <li>Secure, lace-up shoes (no sandals or boots)</li>
        <li>Remove jewelry and empty pockets</li>
        <li>Wear contacts instead of glasses if possible</li>
      </ul>

      <h2>The Day of Your Jump</h2>
      <p>Here's what to expect when you arrive at the dropzone:</p>
      <ol>
        <li><strong>Check-in:</strong> Complete paperwork and waivers</li>
        <li><strong>Training:</strong> 15-30 minute ground school</li>
        <li><strong>Gear up:</strong> Your instructor will help with harness</li>
        <li><strong>Board the plane:</strong> 15-20 minute ride to altitude</li>
        <li><strong>Exit:</strong> The most thrilling part!</li>
        <li><strong>Freefall:</strong> 45-60 seconds of pure adrenaline</li>
        <li><strong>Canopy ride:</strong> 4-7 minutes under parachute</li>
        <li><strong>Landing:</strong> Gentle touchdown</li>
      </ol>

      <h2>Safety First</h2>
      <p>Tandem skydiving is extremely safe when done at reputable dropzones. Your instructor has hundreds or thousands of jumps and extensive training. Modern equipment includes automatic activation devices as backup safety systems.</p>

      <h2>After Your Jump</h2>
      <p>Once you land, you'll likely experience:</p>
      <ul>
        <li>An incredible adrenaline rush</li>
        <li>A huge smile that won't go away</li>
        <li>The desire to go again immediately</li>
        <li>Stories you'll tell for years</li>
      </ul>

      <p>Many people describe their first skydive as life-changing. Welcome to the sky!</p>
    `,
    relatedPosts: [
      'understanding-aff-training',
      'skydiving-gear-basics',
      'choosing-right-dropzone',
    ],
  },
};

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = blogPosts[slug as keyof typeof blogPosts];

  if (!post) {
    notFound();
  }

  const BlogContent = () => (
    <article className="prose prose-lg max-w-none">
      <div dangerouslySetInnerHTML={{ __html: post.content }} />
    </article>
  );

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <Button variant="ghost" asChild>
            <Link href="/blog">
              <ChevronLeft className="h-4 w-4 mr-2" />
              Back to Blog
            </Link>
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Post Header */}
        <header className="mb-8">
          <div className="flex items-center gap-2 mb-4">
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

          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            {post.title}
          </h1>

          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4 text-gray-600">
              <span className="flex items-center">
                <User className="h-4 w-4 mr-2" />
                {post.author}
              </span>
              <span className="flex items-center">
                <Calendar className="h-4 w-4 mr-2" />
                {new Date(post.date).toLocaleDateString()}
              </span>
              <span className="flex items-center">
                <Clock className="h-4 w-4 mr-2" />
                {post.readTime}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Bookmark className="h-4 w-4 mr-2" />
                Save
              </Button>
              <Button variant="outline" size="sm">
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </Button>
            </div>
          </div>
        </header>

        {/* Post Content */}
        {post.premium ? (
          <PaywallGate feature="guides" showPreview={true}>
            <BlogContent />
          </PaywallGate>
        ) : (
          <BlogContent />
        )}

        {/* Tags */}
        <div className="mt-8 pt-8 border-t">
          <div className="flex items-center gap-2">
            <span className="text-gray-600">Tags:</span>
            {post.tags.map(tag => (
              <Link
                key={tag}
                href={`/blog?tag=${encodeURIComponent(tag)}`}
                className="px-3 py-1 bg-gray-100 text-sm rounded-full hover:bg-gray-200 transition-colors"
              >
                {tag}
              </Link>
            ))}
          </div>
        </div>

        {/* Social Share */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-lg">Share this article</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Button variant="outline" size="sm">
                <Twitter className="h-4 w-4 mr-2" />
                Twitter
              </Button>
              <Button variant="outline" size="sm">
                <Facebook className="h-4 w-4 mr-2" />
                Facebook
              </Button>
              <Button variant="outline" size="sm">
                <Linkedin className="h-4 w-4 mr-2" />
                LinkedIn
              </Button>
              <Button variant="outline" size="sm">
                <LinkIcon className="h-4 w-4 mr-2" />
                Copy Link
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Newsletter CTA */}
        <Card className="mt-8 bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle>Get more content like this</CardTitle>
            <CardDescription>
              Join 5,000+ skydivers getting weekly guides and industry updates
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="flex gap-3">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 px-3 py-2 border rounded-md"
              />
              <Button>Subscribe</Button>
            </form>
          </CardContent>
        </Card>

        {/* Related Posts */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Related Articles
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              'european-circuit-dropzones',
              'understanding-aff-training',
              'dropzone-marketing-digital-age',
            ].map(postId => (
              <Card key={postId} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <Badge variant="outline" className="mb-2 w-fit">
                    Guide
                  </Badge>
                  <CardTitle className="text-lg">
                    <Link
                      href={`/blog/${postId}`}
                      className="hover:text-blue-600"
                    >
                      Related Article Title
                    </Link>
                  </CardTitle>
                  <CardDescription>
                    Brief description of the related article content...
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
