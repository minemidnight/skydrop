import {
  CheckCircle,
  DollarSign,
  Globe,
  Mail,
  MapPin,
  Phone,
  Star,
} from 'lucide-react';

import { MapLeafletDynamic } from './MapLeafletDynamic';
import { ReviewForm } from './ReviewForm';

import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import { useAuth } from '~/lib/auth';

interface Dropzone {
  id: string;
  name: string;
  description: string;
  country: string;
  region: string;
  city: string;
  latitude: number;
  longitude: number;
  website?: string;
  phone?: string;
  email?: string;
  priceTandem?: number;
  priceAff?: number;
  hasAff?: boolean;
  isYearRound?: boolean;
}

interface Review {
  id: string;
  rating: number;
  title: string | null;
  content: string | null;
  createdAt: string;
  user: { name: string | null } | null;
  isAnonymous: boolean;
}

interface DropzoneDetailProps {
  dropzone: Dropzone;
  reviews: Review[];
}

function ReviewItem({ review }: { review: Review }) {
  return (
    <div className="border-t border-gray-200 pt-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <div className="flex items-center">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`h-5 w-5 ${
                  i < review.rating
                    ? 'text-yellow-400 fill-current'
                    : 'text-gray-300'
                }`}
              />
            ))}
          </div>
          <p className="ml-2 text-sm font-medium text-gray-900">
            {review.title}
          </p>
        </div>
        <p className="text-sm text-gray-500">
          {new Date(review.createdAt).toLocaleDateString()}
        </p>
      </div>
      <p className="mt-4 text-gray-700">{review.content}</p>
      <p className="mt-2 text-sm text-gray-500 font-medium">
        -{' '}
        {review.isAnonymous
          ? 'Anonymous Skydiver'
          : (review.user?.name ?? 'A Skydiver')}
      </p>
    </div>
  );
}

export function DropzoneDetail({ dropzone, reviews }: DropzoneDetailProps) {
  const { user } = useAuth();
  const marker = {
    id: dropzone.id,
    name: dropzone.name,
    latitude: dropzone.latitude,
    longitude: dropzone.longitude,
  };

  return (
    <div>
      <h1 className="text-4xl font-bold text-gray-900">{dropzone.name}</h1>
      <div className="flex items-center text-gray-500 mt-2 mb-6">
        <MapPin className="h-5 w-5 mr-2" />
        <span>
          {dropzone.city}, {dropzone.region}, {dropzone.country}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">About</h2>
            <p className="text-gray-700 leading-relaxed">
              {dropzone.description}
            </p>
          </Card>
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Location</h2>
            <MapLeafletDynamic markers={[marker]} />
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Reviews ({reviews.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {user && <ReviewForm dropzoneId={dropzone.id} />}
              <div className="mt-6 space-y-6">
                {reviews.length > 0 ? (
                  reviews.map(review => (
                    <ReviewItem key={review.id} review={review} />
                  ))
                ) : (
                  <p className="text-gray-500">
                    No reviews yet. Be the first to share your experience!
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Details</h2>
            <ul className="space-y-3 text-gray-700">
              {dropzone.website && (
                <li className="flex items-center">
                  <Globe className="h-4 w-4 mr-3 text-gray-400" />
                  <a
                    href={dropzone.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    {dropzone.website}
                  </a>
                </li>
              )}
              {dropzone.phone && (
                <li className="flex items-center">
                  <Phone className="h-4 w-4 mr-3 text-gray-400" />
                  {dropzone.phone}
                </li>
              )}
              {dropzone.email && (
                <li className="flex items-center">
                  <Mail className="h-4 w-4 mr-3 text-gray-400" />
                  {dropzone.email}
                </li>
              )}
            </ul>
          </Card>
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Pricing</h2>
            <ul className="space-y-3 text-gray-700">
              {dropzone.priceTandem && (
                <li className="flex items-center">
                  <DollarSign className="h-4 w-4 mr-3 text-gray-400" />
                  Tandem Jump: ${dropzone.priceTandem}
                </li>
              )}
              {dropzone.priceAff && (
                <li className="flex items-center">
                  <DollarSign className="h-4 w-4 mr-3 text-gray-400" />
                  AFF Course: ${dropzone.priceAff}
                </li>
              )}
            </ul>
          </Card>
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Features</h2>
            <ul className="space-y-3 text-gray-700">
              {dropzone.hasAff && (
                <li className="flex items-center">
                  <CheckCircle className="h-4 w-4 mr-3 text-green-500" />
                  AFF Program Available
                </li>
              )}
              {dropzone.isYearRound && (
                <li className="flex items-center">
                  <CheckCircle className="h-4 w-4 mr-3 text-green-500" />
                  Open Year-Round
                </li>
              )}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
