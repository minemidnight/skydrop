import type {
  DropzoneAircraft,
  DropzoneReview,
  DropzoneWithReviews,
} from '@skydrop/types';
import { Card, CardContent, CardHeader, CardTitle, cn } from '@skydrop/ui';
import { formatPrice } from '@skydrop/utils';
import {
  CheckCircle,
  DollarSign,
  Globe,
  Mail,
  MapPin,
  Mountain,
  Phone,
  Plane,
  Star,
  Users,
} from 'lucide-react';
import type { ElementType, ReactNode } from 'react';

import { MapLeafletDynamic } from './MapLeafletDynamic';
import { ReviewForm } from './ReviewForm';

import { useAuth } from '~/lib/auth';

interface DropzoneDetailProps {
  dropzone: DropzoneWithReviews;
  reviews?: DropzoneReview[];
}

// --- Sub-components for better organization ---

function KeyStat({
  icon: Icon,
  label,
  value,
}: {
  icon: ElementType;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center p-4 bg-gray-50 rounded-lg text-center">
      <Icon className="h-8 w-8 text-blue-600 mb-2" />
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-xl font-bold text-gray-900">{value}</span>
    </div>
  );
}

function FeatureList({ dropzone }: { dropzone: DropzoneWithReviews }) {
  const features = [
    { label: 'AFF Program', value: dropzone.hasAff },
    { label: 'Open Year-Round', value: dropzone.isYearRound },
    { label: 'On-site Accommodation', value: dropzone.hasAccommodation },
    { label: 'Restaurant / Cafe', value: dropzone.hasRestaurant },
    { label: 'Equipment Rental', value: dropzone.hasEquipmentRental },
    { label: 'Indoor Wind Tunnel', value: dropzone.facilities?.indoorTunnel },
  ];

  return (
    <ul className="space-y-3 text-gray-700">
      {features
        .filter(f => f.value)
        .map(feature => (
          <li key={feature.label} className="flex items-center">
            <CheckCircle className="h-4 w-4 mr-3 text-green-500 flex-shrink-0" />
            <span>{feature.label}</span>
          </li>
        ))}
    </ul>
  );
}

function AircraftInfo({ aircraft }: { aircraft: DropzoneAircraft[] }) {
  return (
    <div className="space-y-3">
      {aircraft.map((plane, index) => (
        <div key={index} className="flex items-center p-2 bg-gray-50 rounded">
          <Plane className="h-5 w-5 mr-3 text-gray-500" />
          <div>
            <p className="font-medium text-gray-800">{plane.type}</p>
            {typeof plane.capacity === 'number' ? (
              <p className="text-sm text-gray-500">Capacity: {plane.capacity}</p>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}

function ReviewItem({ review }: { review: DropzoneReview }) {
  return (
    <div className="border-t border-gray-200 pt-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <div className="flex items-center">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={cn(
                  'h-5 w-5',
                  i < review.rating
                    ? 'text-yellow-400 fill-current'
                    : 'text-gray-300'
                )}
              />
            ))}
          </div>
          <p className="ml-2 text-sm font-medium text-gray-900">
            {review.title ?? 'Skydiver Review'}
          </p>
        </div>
        <p className="text-sm text-gray-500">
          {new Date(review.createdAt).toLocaleDateString()}
        </p>
      </div>
      <p className="mt-4 text-gray-700">
        {review.content ?? 'No written feedback provided.'}
      </p>
      <p className="mt-2 text-sm text-gray-500 font-medium">
        -{' '}
        {review.isAnonymous
          ? 'Anonymous Skydiver'
          : (review.user?.name ?? 'A Skydiver')}
      </p>
    </div>
  );
}

// --- Main Component ---

export function DropzoneDetail({ dropzone, reviews }: DropzoneDetailProps) {
  const { user } = useAuth();
  const reviewList = reviews ?? dropzone.reviews ?? [];
  const marker = {
    id: dropzone.id,
    name: dropzone.name,
    latitude: dropzone.latitude,
    longitude: dropzone.longitude,
  };

  const altitudeFt = dropzone.altitudeMeters
    ? Math.round(dropzone.altitudeMeters * 3.28084)
    : null;

  const tandemPrice =
    dropzone.pricing.tandem?.formatted ??
    (dropzone.priceTandem
      ? formatPrice(dropzone.priceTandem, dropzone.currency)
      : null);

  const affPrice =
    dropzone.pricing.aff?.formatted ??
    (dropzone.priceAff ? formatPrice(dropzone.priceAff, dropzone.currency) : null);

  const locationParts = [dropzone.city, dropzone.region, dropzone.country]
    .filter((part): part is string => Boolean(part))
    .join(', ');

  return (
    <div>
      {/* Header */}
      <h1 className="text-4xl font-bold text-gray-900">{dropzone.name}</h1>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2 mb-6 text-gray-500">
        <div className="flex items-center">
          <MapPin className="h-5 w-5 mr-2" />
          <span>{locationParts || 'Location unavailable'}</span>
        </div>
        {typeof dropzone.rating === 'number' && (
          <div className="flex items-center">
            <Star className="h-5 w-5 mr-1 text-yellow-400 fill-current" />
            <span className="font-bold text-gray-700">
              {dropzone.rating.toFixed(1)}
            </span>
            <span className="ml-1">({reviewList.length} reviews)</span>
          </div>
        )}
      </div>

      {/* Key Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {tandemPrice && (
          <KeyStat
            icon={DollarSign}
            label="Tandem Price"
            value={tandemPrice}
          />
        )}
        {affPrice && (
          <KeyStat icon={DollarSign} label="AFF Price" value={affPrice} />
        )}
        {altitudeFt && (
          <KeyStat
            icon={Mountain}
            label="Jump Altitude"
            value={`${altitudeFt.toLocaleString()} ft`}
          />
        )}
        {dropzone.aircraft && dropzone.aircraft.length > 0 && (
          <KeyStat
            icon={Plane}
            label="Aircraft Fleet"
            value={dropzone.aircraft.length}
          />
        )}
        <KeyStat icon={Users} label="Reviews" value={reviewList.length} />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>About {dropzone.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 leading-relaxed">
                {dropzone.description ?? 'No description available yet.'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Location</CardTitle>
            </CardHeader>
            <CardContent className="h-96">
              <MapLeafletDynamic markers={[marker]} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Reviews ({reviewList.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {user && <ReviewForm dropzoneId={dropzone.id} />}
              <div className="mt-6 space-y-6">
                {reviewList.length > 0 ? (
                  reviewList.map(review => (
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

        <div className="lg:col-span-1 space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Contact & Info</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-gray-700">
                {dropzone.website && (
                  <li className="flex items-center">
                    <Globe className="h-4 w-4 mr-3 text-gray-400" />
                    <a
                      href={dropzone.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline truncate"
                    >
                      Visit Website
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
                    <a
                      href={`mailto:${dropzone.email}`}
                      className="text-blue-600 hover:underline truncate"
                    >
                      {dropzone.email}
                    </a>
                  </li>
                )}
              </ul>
              
              {/* LEAD GEN: Book Now Button */}
              {dropzone.website && (
                <a
                  href={dropzone.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 block w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg text-center transition-colors"
                  onClick={async () => {
                    // Track in PostHog
                    if (typeof window !== 'undefined' && (window as any).posthog) {
                      (window as any).posthog.capture('dropzone_book_click', {
                        dropzone_id: dropzone.id,
                        dropzone_name: dropzone.name,
                        website: dropzone.website,
                      });
                    }
                    
                    // Track in database (fire and forget)
                    try {
                      const apiUrl = typeof window !== 'undefined' 
                        ? (window as any).__ENV__?.VITE_API_URL || 'http://localhost:47201'
                        : 'http://localhost:47201';
                      fetch(`${apiUrl}/api/dropzones/${dropzone.id}/track-click`, {
                        method: 'POST',
                      }).catch(() => {
                        // Silently fail - don't block navigation
                      });
                    } catch {
                      // Silently fail
                    }
                  }}
                >
                  Book Now →
                </a>
              )}
              
              {/* LEAD GEN: Claim Listing CTA */}
              {!dropzone.isClaimed && (
                <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm font-semibold text-yellow-900 mb-2">
                    Own this dropzone?
                  </p>
                  <p className="text-xs text-yellow-700 mb-3">
                    Claim your listing to update pricing, photos, and get featured placement.
                  </p>
                  <a
                    href="/for-dropzones"
                    className="block w-full bg-yellow-600 hover:bg-yellow-700 text-white font-medium py-2 px-4 rounded text-center text-sm transition-colors"
                  >
                    Claim This Listing
                  </a>
                </div>
              )}
            </CardContent>
          </Card>

          {dropzone.aircraft && dropzone.aircraft.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Aircraft Fleet</CardTitle>
              </CardHeader>
              <CardContent>
                <AircraftInfo aircraft={dropzone.aircraft} />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Features & Facilities</CardTitle>
            </CardHeader>
            <CardContent>
              <FeatureList dropzone={dropzone} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
