'use client';

import Link from 'next/link';
import { slugify } from '@/lib/slug';
import {
  formatCurrency,
  formatCurrencyWithConversion,
  getDisplayRate,
} from '@/lib/currency';
import { useCurrency } from './CurrencyProvider';
import WeatherBadge from './WeatherBadge';
import { useState, useEffect } from 'react';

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
  verified?: boolean;
};

export default function DropzoneCardWithCurrency(props: DropzoneCardProps) {
  const { displayCurrency, rates } = useCurrency();
  const location = [props.city, props.region, props.country]
    .filter(Boolean)
    .join(', ');

  // Weather state
  const [weatherData, setWeatherData] = useState<{
    current?: { temperature: number; conditions: string; windSpeed: number };
    currentMonth?: { data?: { jumpableDaysPct: number } };
    bestMonths?: string[];
  } | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // Fetch weather data
  useEffect(() => {
    const fetchWeather = async () => {
      setWeatherLoading(true);
      try {
        const response = await fetch(`/api/weather/${props.id}`);
        if (response.ok) {
          const data = await response.json();
          setWeatherData(data);
        }
      } catch (error) {
        console.error('Failed to fetch weather data:', error);
      } finally {
        setWeatherLoading(false);
      }
    };

    fetchWeather();
  }, [props.id]);

  // Get conversion rate for display
  const originalCurrency = props.currency || 'USD';
  const conversionRate =
    displayCurrency === 'local'
      ? 1
      : getDisplayRate(originalCurrency, displayCurrency, rates);

  // Format prices with conversion
  const formatPrice = (amount: number | null) => {
    if (displayCurrency === 'local') {
      return formatCurrency(amount, originalCurrency);
    }
    return formatCurrencyWithConversion(
      amount,
      originalCurrency,
      displayCurrency,
      conversionRate || undefined
    );
  };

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
    <div className="rounded-md border p-4 shadow-sm bg-white dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            {props.name}
            {props.verified && (
              <span
                className="text-[10px] inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700"
                title="Verified dropzone"
              >
                Verified
              </span>
            )}
          </h3>
          <p className="text-sm text-zinc-500">{location}</p>
          <StarRating
            rating={props.rating ?? null}
            reviewCount={props.reviewCount}
          />

          {/* Weather information */}
          {weatherData && (
            <div className="mt-2">
              <WeatherBadge
                jumpableDaysPct={
                  weatherData.currentMonth?.data?.jumpableDaysPct
                }
                currentTemp={weatherData.current?.temperature}
                conditions={weatherData.current?.conditions}
                windSpeed={weatherData.current?.windSpeed}
                bestMonths={weatherData.bestMonths?.slice(0, 2)}
                size="sm"
              />
            </div>
          )}

          {weatherLoading && (
            <div className="mt-2">
              <span className="text-xs text-gray-500 animate-pulse">
                Loading weather...
              </span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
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
          {props.priceTandem && (
            <span
              className="text-[10px] inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-700"
              title="Tandem available"
            >
              Tandem
            </span>
          )}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div>
          <span className="font-medium">Tandem:</span>{' '}
          <span
            className={
              conversionRate &&
              displayCurrency !== 'local' &&
              originalCurrency !== displayCurrency
                ? 'text-blue-600'
                : ''
            }
          >
            {formatPrice(props.priceTandem)}
          </span>
        </div>
        <div>
          <span className="font-medium">AFF:</span>{' '}
          <span
            className={
              conversionRate &&
              displayCurrency !== 'local' &&
              originalCurrency !== displayCurrency
                ? 'text-blue-600'
                : ''
            }
          >
            {formatPrice(props.priceAff)}
          </span>
        </div>
      </div>

      {/* Currency conversion indicator */}
      {displayCurrency !== 'local' &&
        originalCurrency !== displayCurrency &&
        conversionRate && (
          <div className="mt-2 text-xs text-blue-600 dark:text-blue-400">
            Converted from {originalCurrency} • Rate may vary
          </div>
        )}

      <div className="mt-3 flex justify-between items-center">
        <Link
          href={`/dropzone/${props.id}-${slugify(props.name)}`}
          className="text-sm text-blue-600 hover:text-blue-700 underline font-medium"
        >
          View Details & Reviews
        </Link>
        {/* Developer-only JSON link removed from UI */}
      </div>
    </div>
  );
}
