import Link from 'next/link';
import { formatCurrency } from '@/lib/currency';

export type DropzoneCardProps = {
  id: string;
  name: string;
  country: string;
  city: string | null;
  region: string | null;
  priceTandem: number | null;
  priceAff: number | null;
  website: string | null;
  currency?: string | null;
  rating?: number | null;
  reviewCount?: number;
};

export default function DropzoneCard(props: DropzoneCardProps) {
  const location = [props.city, props.region, props.country]
    .filter(Boolean)
    .join(', ');

  // Rating component
  const StarRating = ({
    rating,
    reviewCount,
  }: {
    rating: number | null;
    reviewCount?: number;
  }) => {
    if (!rating) return null;

    const stars = Math.round(rating * 2) / 2; // Round to nearest 0.5
    const fullStars = Math.floor(stars);
    const hasHalfStar = stars % 1 !== 0;

    return (
      <div className="flex items-center gap-1 text-xs">
        <div className="flex">
          {[...Array(5)].map((_, i) => (
            <span
              key={i}
              className={
                i < fullStars
                  ? 'text-yellow-400'
                  : i === fullStars && hasHalfStar
                    ? 'text-yellow-200'
                    : 'text-gray-300'
              }
            >
              ★
            </span>
          ))}
        </div>
        <span className="text-gray-600 dark:text-gray-400">
          {rating.toFixed(1)} {reviewCount ? `(${reviewCount})` : ''}
        </span>
      </div>
    );
  };

  return (
    <article className="rounded-md border p-4 shadow-sm bg-white dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold">{props.name}</h3>
          <p className="text-sm text-zinc-500">{location}</p>
          <StarRating
            rating={props.rating ?? null}
            reviewCount={props.reviewCount}
          />
        </div>
        {props.website && (
          <a
            href={props.website}
            target="_blank"
            rel="noreferrer"
            className="text-sm text-blue-600 underline"
          >
            Website
          </a>
        )}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div>
          <span className="font-medium">Tandem:</span>{' '}
          {formatCurrency(props.priceTandem, props.currency ?? 'USD')}
        </div>
        <div>
          <span className="font-medium">AFF:</span>{' '}
          {formatCurrency(props.priceAff, props.currency ?? 'USD')}
        </div>
      </div>
      <div className="mt-3 flex justify-between items-center">
        <Link
          href={`/dropzone/${props.id}`}
          className="text-sm text-blue-600 hover:text-blue-700 underline font-medium"
        >
          View Details & Reviews
        </Link>
        <Link
          href={`/api/dropzones/${props.id}`}
          className="text-xs text-zinc-500 underline"
        >
          JSON
        </Link>
      </div>
    </article>
  );
}
