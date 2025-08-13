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
  CheckCircle,
  AlertCircle,
  Heart,
  Users,
  Shield,
  Calendar,
  DollarSign,
  Camera,
  MapPin,
  Clock,
  Weight,
  Info,
} from 'lucide-react';
import Link from 'next/link';

export default function TandemPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white">
        <div className="max-w-7xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Your First Tandem Skydive
            </h1>
            <p className="text-xl md:text-2xl text-blue-100 max-w-3xl mx-auto">
              Experience the thrill of freefall safely attached to an
              experienced instructor
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" variant="secondary" asChild>
                <Link href="/directory?tandem=true">
                  Find Dropzones Near You
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="bg-white/10 border-white text-white hover:bg-white/20"
                asChild
              >
                <Link href="#what-to-expect">Learn What to Expect</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        {/* Key Benefits */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Card>
            <CardHeader>
              <Shield className="h-8 w-8 text-blue-600 mb-2" />
              <CardTitle>100% Safe</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Tandem instructors have thousands of jumps and extensive
                training. Modern equipment includes automatic safety devices.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Users className="h-8 w-8 text-blue-600 mb-2" />
              <CardTitle>No Experience Needed</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Just 15-30 minutes of training and you're ready to jump. Your
                instructor handles everything technical.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Heart className="h-8 w-8 text-blue-600 mb-2" />
              <CardTitle>Life-Changing</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Most people describe their first skydive as one of the best
                experiences of their life. Join millions who've taken the leap!
              </p>
            </CardContent>
          </Card>
        </div>

        {/* What to Expect */}
        <div id="what-to-expect" className="mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
            What to Expect on Jump Day
          </h2>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">
                    1. Arrival & Check-In
                  </CardTitle>
                  <Badge variant="outline">
                    <Clock className="h-3 w-3 mr-1" />
                    30 min
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>Complete paperwork and safety waivers</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>Meet your tandem instructor</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>Get fitted for your harness</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">2. Training</CardTitle>
                  <Badge variant="outline">
                    <Clock className="h-3 w-3 mr-1" />
                    15-30 min
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>Learn body position for exit and freefall</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>Practice landing position</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>Review hand signals and communication</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">3. The Flight Up</CardTitle>
                  <Badge variant="outline">
                    <Clock className="h-3 w-3 mr-1" />
                    15-20 min
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>Board the aircraft with your instructor</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>
                      Enjoy scenic views as you climb to altitude (10,000-14,000
                      ft)
                    </span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>Final equipment check and attachment</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-2 border-blue-500">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">4. The Jump!</CardTitle>
                  <Badge className="bg-blue-600">
                    <Clock className="h-3 w-3 mr-1" />
                    45-60 sec freefall
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>Exit the aircraft attached to your instructor</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>Experience the rush of freefall at 120+ mph</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>
                      Your instructor deploys the parachute at 5,000 ft
                    </span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">
                    5. Canopy Flight & Landing
                  </CardTitle>
                  <Badge variant="outline">
                    <Clock className="h-3 w-3 mr-1" />
                    4-7 min
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>Peaceful parachute ride with amazing views</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>Your instructor may let you steer</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                    <span>Gentle landing back at the dropzone</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Requirements & Restrictions */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <Card>
            <CardHeader>
              <CardTitle>Requirements</CardTitle>
              <CardDescription>What you need to tandem skydive</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                <li className="flex items-start">
                  <Weight className="h-5 w-5 text-blue-600 mr-3 mt-0.5" />
                  <div>
                    <p className="font-medium">Weight Limits</p>
                    <p className="text-sm text-gray-600">
                      Usually 200-250 lbs depending on dropzone
                    </p>
                  </div>
                </li>
                <li className="flex items-start">
                  <Calendar className="h-5 w-5 text-blue-600 mr-3 mt-0.5" />
                  <div>
                    <p className="font-medium">Age Requirements</p>
                    <p className="text-sm text-gray-600">
                      18+ (some allow 16-17 with parental consent)
                    </p>
                  </div>
                </li>
                <li className="flex items-start">
                  <Heart className="h-5 w-5 text-blue-600 mr-3 mt-0.5" />
                  <div>
                    <p className="font-medium">Health</p>
                    <p className="text-sm text-gray-600">
                      Generally good health, no heart conditions
                    </p>
                  </div>
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>What to Wear</CardTitle>
              <CardDescription>Dress for comfort and safety</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                <li className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                  <span>Comfortable, weather-appropriate clothing</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                  <span>Secure, lace-up shoes (no sandals/boots)</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                  <span>Remove jewelry and empty pockets</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5" />
                  <span>Wear contacts instead of glasses if possible</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Pricing Info */}
        <Card className="mb-12">
          <CardHeader>
            <CardTitle>Pricing & Packages</CardTitle>
            <CardDescription>What to expect for costs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <div className="flex items-center mb-2">
                  <DollarSign className="h-5 w-5 text-green-600 mr-2" />
                  <h3 className="font-semibold">Basic Tandem</h3>
                </div>
                <p className="text-2xl font-bold mb-1">$199-299</p>
                <p className="text-sm text-gray-600">
                  Just the jump, no extras
                </p>
              </div>

              <div>
                <div className="flex items-center mb-2">
                  <Camera className="h-5 w-5 text-blue-600 mr-2" />
                  <h3 className="font-semibold">With Video/Photos</h3>
                </div>
                <p className="text-2xl font-bold mb-1">$299-399</p>
                <p className="text-sm text-gray-600">
                  Capture the memory forever
                </p>
              </div>

              <div>
                <div className="flex items-center mb-2">
                  <Users className="h-5 w-5 text-purple-600 mr-2" />
                  <h3 className="font-semibold">Group Discounts</h3>
                </div>
                <p className="text-2xl font-bold mb-1">10-20% off</p>
                <p className="text-sm text-gray-600">For 5+ jumpers</p>
              </div>
            </div>

            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <div className="flex items-start">
                <Info className="h-5 w-5 text-blue-600 mr-2 mt-0.5" />
                <p className="text-sm text-blue-800">
                  Prices vary by location and altitude. Use our directory to
                  find exact pricing for dropzones near you.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* FAQ Section */}
        <div className="mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
            Frequently Asked Questions
          </h2>

          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  Is tandem skydiving safe?
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Tandem skydiving is extremely safe. Your instructor has
                  thousands of jumps, and modern equipment includes automatic
                  activation devices as backup safety systems. Statistically,
                  skydiving is safer than many everyday activities.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  What if I'm afraid of heights?
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Many skydivers are afraid of heights! At jumping altitude,
                  you're so high that you don't get the same sensation as being
                  on a tall building. Most people find the experience
                  exhilarating rather than scary.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  Can I breathe during freefall?
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Yes! The air is rushing past you, not away from you. Just
                  breathe normally through your nose or mouth. Your instructor
                  will remind you if needed.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  How long does everything take?
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Plan for 3-4 hours at the dropzone. This includes check-in,
                  training, waiting for your turn, the jump itself, and
                  celebrating afterwards. Weather can cause delays, so keep your
                  schedule flexible.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* CTA Section */}
        <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
          <CardContent className="pt-8 pb-8 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Ready to Take the Leap?
            </h2>
            <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
              Find tandem skydiving centers near you and compare prices,
              reviews, and availability.
            </p>
            <Button size="lg" asChild>
              <Link href="/directory?tandem=true">
                <MapPin className="h-5 w-5 mr-2" />
                Find Dropzones Near You
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
