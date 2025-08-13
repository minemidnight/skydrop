import { prisma } from '@/server/db';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import { formatCurrency } from '@/lib/currency';
import ReviewForm from './ReviewForm';
import ReviewsList from './ReviewsList';

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const [pureId] = id.split('-');
  const dropzone = await prisma.dropzone.findUnique({
    where: { id: pureId },
    include: {
      reviews: {
        where: { isApproved: true },
        select: { rating: true },
      },
    },
  });

  if (!dropzone) {
    return {
      title: 'Dropzone Not Found',
      description: 'The requested dropzone could not be found.',
    };
  }

  const location = [dropzone.city, dropzone.region, dropzone.country]
    .filter(Boolean)
    .join(', ');
  const ratings = dropzone.reviews.map(r => r.rating);
  const avgRating =
    ratings.length > 0
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : null;

  const title = `${dropzone.name} - Skydiving in ${location}`;
  const description = `${
    dropzone.description
      ? dropzone.description.substring(0, 160)
      : `Experience skydiving at ${dropzone.name} in ${location}. ${
          dropzone.priceTandem
            ? `Tandem jumps from ${formatCurrency(dropzone.priceTandem, dropzone.currency)}. `
            : ''
        }${dropzone.hasAff ? 'AFF training available. ' : ''}${
          dropzone.indoorTunnel ? 'Indoor wind tunnel on-site. ' : ''
        }${avgRating ? `Rated ${avgRating.toFixed(1)}/5 by ${ratings.length} reviews.` : ''}`
  }`;

  const keywords = [
    'skydiving',
    dropzone.name.toLowerCase(),
    dropzone.country.toLowerCase(),
    dropzone.region?.toLowerCase(),
    dropzone.city?.toLowerCase(),
    'tandem jump',
    'parachuting',
    ...(dropzone.hasAff ? ['aff training'] : []),
    ...(dropzone.indoorTunnel ? ['wind tunnel', 'indoor skydiving'] : []),
    ...(dropzone.isYearRound
      ? ['year round skydiving']
      : ['seasonal skydiving']),
  ].filter(Boolean);

  return {
    title,
    description,
    keywords: keywords.join(', '),
    alternates: {
      canonical: `/dropzone/${pureId}`,
    },
    openGraph: {
      title,
      description,
      type: 'website',
      locale: 'en_US',
      url: `/dropzone/${pureId}`,
      siteName: 'SkyDrop Directory',
      images: [
        {
          url: '/og-dropzone.jpg',
          width: 1200,
          height: 630,
          alt: `${dropzone.name} - Skydiving Dropzone`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/twitter-dropzone.jpg'],
    },
    other: {
      'geo.region': dropzone.country,
      'geo.placename': location,
      'geo.position': `${dropzone.latitude};${dropzone.longitude}`,
      ICBM: `${dropzone.latitude}, ${dropzone.longitude}`,
    },
  };
}

export default async function DropzonePage({ params }: Props) {
  const { id } = await params;
  const [pureId] = id.split('-');
  const dropzone = await prisma.dropzone.findUnique({
    where: { id: pureId },
    include: {
      reviews: {
        where: { isApproved: true },
        include: {
          user: {
            select: { email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!dropzone) {
    notFound();
  }

  // Calculate average rating
  const ratings = dropzone.reviews.map(r => r.rating);
  const avgRating =
    ratings.length > 0
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : null;
  const location = [dropzone.city, dropzone.region, dropzone.country]
    .filter(Boolean)
    .join(', ');

  // Generate structured data
  const { generateDropzoneStructuredData } = await import('@/lib/currency');
  const structuredData = generateDropzoneStructuredData(dropzone);

  return (
    <>
      {/* Schema.org Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData),
        }}
      />

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <header className="mb-8">
          <nav className="flex items-center gap-2 mb-4" aria-label="Breadcrumb">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded"
              aria-label="Return to dropzone directory"
            >
              <span aria-hidden>←</span> Back to Directory
            </Link>
            <span className="text-xs text-zinc-400">/</span>
            <Link
              href={`/country/${encodeURIComponent(dropzone.country)}`}
              className="text-sm text-zinc-600 hover:text-zinc-800"
            >
              {dropzone.country}
            </Link>
            {dropzone.region && (
              <>
                <span className="text-xs text-zinc-400">/</span>
                <Link
                  href={`/country/${encodeURIComponent(dropzone.country)}/${encodeURIComponent(dropzone.region)}`}
                  className="text-sm text-zinc-600 hover:text-zinc-800"
                >
                  {dropzone.region}
                </Link>
              </>
            )}
          </nav>
          <h1 className="h1 text-gray-900 dark:text-white mb-1 tracking-tight">
            {dropzone.name}
          </h1>
          <p
            className="text-sm text-zinc-600 dark:text-gray-300 mb-5"
            role="region"
            aria-label="Location"
          >
            {location}
          </p>

          {/* Rating Display */}
          {avgRating && (
            <div
              className="flex items-center gap-2 mb-4"
              role="region"
              aria-label="Average rating"
            >
              <div
                className="flex"
                role="img"
                aria-label={`${avgRating.toFixed(1)} out of 5 stars`}
              >
                {[...Array(5)].map((_, i) => (
                  <span
                    key={i}
                    className={
                      i < Math.round(avgRating)
                        ? 'text-yellow-400'
                        : 'text-gray-300'
                    }
                    aria-hidden="true"
                  >
                    ★
                  </span>
                ))}
              </div>
              <span className="text-lg font-medium">
                {avgRating.toFixed(1)}
              </span>
              <span className="text-gray-600 dark:text-gray-400">
                ({dropzone.reviews.length}{' '}
                {dropzone.reviews.length === 1 ? 'review' : 'reviews'})
              </span>
            </div>
          )}
        </header>

        {/* Dropzone Details */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="space-y-6">
            {/* Basic Info */}
            <section
              className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm"
              aria-labelledby="basic-info-heading"
            >
              <h2
                id="basic-info-heading"
                className="text-xl font-semibold mb-4 text-gray-900 dark:text-white"
              >
                Basic Information
              </h2>
              <dl className="space-y-3">
                <div>
                  <dt className="font-medium text-gray-700 dark:text-gray-300">
                    Location:
                  </dt>
                  <dd className="ml-2 text-gray-600 dark:text-gray-400">
                    {location}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-gray-700 dark:text-gray-300">
                    Coordinates:
                  </dt>
                  <dd className="ml-2 text-gray-600 dark:text-gray-400">
                    {dropzone.latitude.toFixed(4)},{' '}
                    {dropzone.longitude.toFixed(4)}
                  </dd>
                </div>
                {dropzone.altitudeMeters && (
                  <div>
                    <dt className="font-medium text-gray-700 dark:text-gray-300">
                      Altitude:
                    </dt>
                    <dd className="ml-2 text-gray-600 dark:text-gray-400">
                      {dropzone.altitudeMeters}m (
                      {Math.round(dropzone.altitudeMeters * 3.28084)}ft)
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            {/* Contact Info */}
            <section
              className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm"
              aria-labelledby="contact-info-heading"
            >
              <h2
                id="contact-info-heading"
                className="text-xl font-semibold mb-4 text-gray-900 dark:text-white"
              >
                Contact Information
              </h2>
              <dl className="space-y-3">
                {dropzone.website && (
                  <div>
                    <dt className="font-medium text-gray-700 dark:text-gray-300">
                      Website:
                    </dt>
                    <dd>
                      <a
                        href={dropzone.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 text-blue-600 hover:text-blue-700 underline focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                        aria-label={`Visit ${dropzone.name} website (opens in new tab)`}
                      >
                        {dropzone.website}
                      </a>
                    </dd>
                  </div>
                )}
                {dropzone.phone && (
                  <div>
                    <dt className="font-medium text-gray-700 dark:text-gray-300">
                      Phone:
                    </dt>
                    <dd>
                      <a
                        href={`tel:${dropzone.phone}`}
                        className="ml-2 text-blue-600 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                        aria-label={`Call ${dropzone.name} at ${dropzone.phone}`}
                      >
                        {dropzone.phone}
                      </a>
                    </dd>
                  </div>
                )}
                {dropzone.email && (
                  <div>
                    <dt className="font-medium text-gray-700 dark:text-gray-300">
                      Email:
                    </dt>
                    <dd>
                      <a
                        href={`mailto:${dropzone.email}`}
                        className="ml-2 text-blue-600 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                        aria-label={`Send email to ${dropzone.name}`}
                      >
                        {dropzone.email}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            </section>
          </div>

          <div className="space-y-6">
            {/* Pricing */}
            <section
              className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm"
              aria-labelledby="pricing-heading"
            >
              <h2
                id="pricing-heading"
                className="text-xl font-semibold mb-4 text-gray-900 dark:text-white"
              >
                Pricing
              </h2>
              <dl className="space-y-3">
                <div>
                  <dt className="font-medium text-gray-700 dark:text-gray-300">
                    Currency:
                  </dt>
                  <dd className="ml-2 text-gray-600 dark:text-gray-400">
                    {dropzone.currency}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-gray-700 dark:text-gray-300">
                    Tandem Jump:
                  </dt>
                  <dd className="ml-2 text-gray-600 dark:text-gray-400">
                    {formatCurrency(dropzone.priceTandem, dropzone.currency)}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-gray-700 dark:text-gray-300">
                    AFF Course:
                  </dt>
                  <dd className="ml-2 text-gray-600 dark:text-gray-400">
                    {formatCurrency(dropzone.priceAff, dropzone.currency)}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Features */}
            <section
              className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm"
              aria-labelledby="features-heading"
            >
              <h2
                id="features-heading"
                className="text-xl font-semibold mb-4 text-gray-900 dark:text-white"
              >
                Features
              </h2>
              <ul className="space-y-2" role="list">
                <li className="flex items-center gap-2">
                  <span
                    className={
                      dropzone.isYearRound ? 'text-green-600' : 'text-red-600'
                    }
                    role="img"
                    aria-label={
                      dropzone.isYearRound ? 'Available' : 'Not available'
                    }
                  >
                    {dropzone.isYearRound ? '✓' : '✗'}
                  </span>
                  <span className="text-gray-700 dark:text-gray-300">
                    Year-round operation
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span
                    className={
                      dropzone.hasAff ? 'text-green-600' : 'text-red-600'
                    }
                    role="img"
                    aria-label={dropzone.hasAff ? 'Available' : 'Not available'}
                  >
                    {dropzone.hasAff ? '✓' : '✗'}
                  </span>
                  <span className="text-gray-700 dark:text-gray-300">
                    AFF training available
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span
                    className={
                      dropzone.indoorTunnel ? 'text-green-600' : 'text-red-600'
                    }
                    role="img"
                    aria-label={
                      dropzone.indoorTunnel ? 'Available' : 'Not available'
                    }
                  >
                    {dropzone.indoorTunnel ? '✓' : '✗'}
                  </span>
                  <span className="text-gray-700 dark:text-gray-300">
                    Indoor tunnel
                  </span>
                </li>
              </ul>
            </section>
          </div>
        </div>

        {/* Description */}
        {dropzone.description && (
          <section
            className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm mb-8"
            aria-labelledby="description-heading"
          >
            <h2
              id="description-heading"
              className="text-xl font-semibold mb-4 text-gray-900 dark:text-white"
            >
              About This Dropzone
            </h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              {dropzone.description}
            </p>
          </section>
        )}

        {/* Reviews Section */}
        <div className="space-y-8">
          <section
            className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm"
            aria-labelledby="review-form-heading"
          >
            <h2
              id="review-form-heading"
              className="text-xl font-semibold mb-6 text-gray-900 dark:text-white"
            >
              Leave a Review
            </h2>
            <ReviewForm dropzoneId={dropzone.id} />
          </section>

          <section
            className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm"
            aria-labelledby="reviews-heading"
          >
            <h2
              id="reviews-heading"
              className="text-xl font-semibold mb-6 text-gray-900 dark:text-white"
            >
              Reviews ({dropzone.reviews.length})
            </h2>
            <ReviewsList reviews={dropzone.reviews} />
          </section>
        </div>
      </div>
    </>
  );
}
