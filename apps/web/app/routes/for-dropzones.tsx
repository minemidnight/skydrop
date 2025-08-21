import { Button } from '@skydrop/ui';
import { Globe, TrendingUp, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

export function meta() {
  return [
    { title: 'For Dropzones - SkyDrop' },
    {
      name: 'description',
      content:
        'Showcase your dropzone to thousands of skydivers worldwide. Join SkyDrop to grow your business.',
    },
  ];
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="text-center">
      <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
        {icon}
      </div>
      <h3 className="text-xl font-semibold text-gray-900 mb-4">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}

export default function ForDropzones() {
  return (
    <div className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-r from-blue-600 to-blue-800 text-white text-center py-20 sm:py-24 lg:py-32">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-extrabold sm:text-5xl lg:text-6xl mb-4">
            Grow Your Skydiving Business
          </h1>
          <p className="mt-4 max-w-2xl mx-auto text-xl text-blue-100">
            Connect with a global community of skydivers and adventure seekers.
            List your dropzone on SkyDrop to increase your visibility and
            bookings.
          </p>
          <div className="mt-8">
            <Button asChild size="lg">
              <Link to="/submit">List Your Dropzone for Free</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-extrabold text-gray-900">
              Why Partner with SkyDrop?
            </h2>
            <p className="mt-4 text-xl text-gray-600">
              The ultimate platform to showcase your dropzone.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<Globe className="h-8 w-8 text-blue-600" />}
              title="Global Reach"
              description="Get discovered by skydivers planning their next adventure, from local jumpers to international tourists."
            />
            <FeatureCard
              icon={<TrendingUp className="h-8 w-8 text-blue-600" />}
              title="Increase Bookings"
              description="Drive more traffic to your website and booking channels with a premium, detailed listing."
            />
            <FeatureCard
              icon={<Users className="h-8 w-8 text-blue-600" />}
              title="Targeted Audience"
              description="Connect directly with a dedicated audience of active skydivers and first-timers looking for their perfect jump."
            />
          </div>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-extrabold text-gray-900">
            Get Listed Today
          </h2>
          <p className="mt-4 text-xl text-gray-600">
            Our basic listing is completely free. Submit your dropzone details,
            and once approved, you'll be visible to thousands of potential
            customers. We are working on premium features for the future!
          </p>
          <div className="mt-8">
            <Button asChild size="lg">
              <Link to="/submit">Submit Your Dropzone</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
