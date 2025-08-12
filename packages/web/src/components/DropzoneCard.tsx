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
    <article className="group rounded-xl border border-zinc-200/80 p-4 shadow-sm bg-white dark:bg-zinc-900 transition hover:shadow-md hover:border-zinc-300">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base md:text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {props.name}
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{location}</p>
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
            className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-white px-2 py-1 text-xs font-medium text-blue-700 shadow-sm transition-colors hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            Website
          </a>
        )}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div>
          <span className="font-medium text-zinc-700 dark:text-zinc-300">
            Tandem:
          </span>{' '}
          {formatCurrency(props.priceTandem, props.currency ?? 'USD')}
        </div>
        <div>
          <span className="font-medium text-zinc-700 dark:text-zinc-300">
            AFF:
          </span>{' '}
          {formatCurrency(props.priceAff, props.currency ?? 'USD')}
        </div>
      </div>
      <div className="mt-3 flex justify-between items-center">
        <Link
          href={`/dropzone/${props.id}`}
          className="inline-flex items-center justify-center rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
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
