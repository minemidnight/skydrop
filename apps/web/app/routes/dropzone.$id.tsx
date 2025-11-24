import type { LoaderFunctionArgs, MetaFunction } from 'react-router-dom';
import { useLoaderData } from 'react-router-dom';
import { dropzoneWithReviewsSchema } from '@skydrop/types';
import type { DropzoneWithReviews } from '@skydrop/types';
import { DropzoneDetail } from '~/components/DropzoneDetail';
import { env } from '~/lib/env';

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  if (!data?.dropzone) {
    return [{ title: 'Dropzone Not Found | SkyDrop' }];
  }

  const dz = data.dropzone;
  const title = `${dz.name} - Skydiving in ${dz.city}, ${dz.region} | SkyDrop`;
  const description = dz.description 
    ? dz.description.substring(0, 155) 
    : `Book a tandem skydive at ${dz.name}. ${dz.priceTandem ? `Prices from $${dz.priceTandem}.` : ''} ${dz.city}, ${dz.region}.`;

  return [
    { title },
    { name: 'description', content: description },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:type', content: 'business.business' },
  ];
};

export async function loader({ params }: LoaderFunctionArgs) {
  const { id } = params;
  
  if (!id) {
    throw new Response('Dropzone ID required', { status: 400 });
  }

  const response = await fetch(`${env.VITE_API_URL}/api/dropzones/${id}`);
  
  if (!response.ok) {
    throw new Response('Dropzone not found', { status: 404 });
  }

  const responseData = await response.json();
  const dropzone = dropzoneWithReviewsSchema.parse(responseData.data);

  return { dropzone };
}

export default function DropzonePage() {
  const { dropzone } = useLoaderData<typeof loader>();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <DropzoneDetail dropzone={dropzone} reviews={dropzone.reviews} />
      
      {/* JSON-LD Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SportsActivityLocation',
            name: dropzone.name,
            description: dropzone.description,
            address: {
              '@type': 'PostalAddress',
              addressLocality: dropzone.city,
              addressRegion: dropzone.region,
              addressCountry: dropzone.country,
            },
            geo: {
              '@type': 'GeoCoordinates',
              latitude: dropzone.latitude,
              longitude: dropzone.longitude,
            },
            telephone: dropzone.phone,
            url: dropzone.website,
            ...(dropzone.rating && {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: dropzone.rating,
                reviewCount: dropzone.reviews.length,
              },
            }),
            ...(dropzone.priceTandem && {
              priceRange: `$${dropzone.priceTandem}`,
            }),
          }),
        }}
      />
    </div>
  );
}
