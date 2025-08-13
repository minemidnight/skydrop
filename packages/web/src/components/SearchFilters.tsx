'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';

export default function SearchFilters() {
  const router = useRouter();
  const params = useSearchParams();

  const [q, setQ] = useState(params.get('q') ?? '');
  const [country, setCountry] = useState(params.get('country') ?? '');
  const [maxPrice, setMaxPrice] = useState(params.get('maxPrice') ?? '');
  const [hasAff, setHasAff] = useState(params.get('hasAff') === 'true');
  const [hasTandem, setHasTandem] = useState(params.get('tandem') === 'true');
  const [indoorTunnel, setIndoorTunnel] = useState(
    params.get('indoorTunnel') === 'true'
  );
  const [isYearRound, setIsYearRound] = useState(
    params.get('isYearRound') === 'true'
  );
  const [lat, setLat] = useState(params.get('lat') ?? '');
  const [lon, setLon] = useState(params.get('lon') ?? '');
  const [radiusKm, setRadiusKm] = useState(params.get('radiusKm') ?? '');
  const [countrySuggestions, setCountrySuggestions] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/dropzones/countries');
        if (!active || !res.ok) return;
        const data = await res.json();
        if (Array.isArray(data?.countries)) {
          setCountrySuggestions(data.countries);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setQ(params.get('q') ?? '');
    setCountry(params.get('country') ?? '');
    setMaxPrice(params.get('maxPrice') ?? '');
    setHasAff(params.get('hasAff') === 'true');
    setHasTandem(params.get('tandem') === 'true');
    setIndoorTunnel(params.get('indoorTunnel') === 'true');
    setIsYearRound(params.get('isYearRound') === 'true');
    setLat(params.get('lat') ?? '');
    setLon(params.get('lon') ?? '');
    setRadiusKm(params.get('radiusKm') ?? '');
  }, [params.toString()]);

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    const s = new URLSearchParams();
    if (q) s.set('q', q);
    if (country) s.set('country', country);
    if (maxPrice) s.set('maxPrice', maxPrice);
    if (hasAff) s.set('hasAff', 'true');
    if (hasTandem) s.set('tandem', 'true');
    if (indoorTunnel) s.set('indoorTunnel', 'true');
    if (isYearRound) s.set('isYearRound', 'true');
    if (lat) s.set('lat', lat);
    if (lon) s.set('lon', lon);
    if (radiusKm) s.set('radiusKm', radiusKm);
    const qs = s.toString();
    router.push(qs ? `/?${qs}` : '/');
  }

  function clearFilters() {
    setQ('');
    setCountry('');
    setMaxPrice('');
    setHasAff(false);
    setHasTandem(false);
    setIndoorTunnel(false);
    setIsYearRound(false);
    setLat('');
    setLon('');
    setRadiusKm('');
    router.push('/');
  }

  function geolocate() {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const newLat = String(pos.coords.latitude);
        const newLon = String(pos.coords.longitude);
        const newRadius = radiusKm || '100';
        setLat(newLat);
        setLon(newLon);
        setRadiusKm(newRadius);
        // Auto-apply filters after geolocation for faster UX
        const s = new URLSearchParams();
        if (q) s.set('q', q);
        if (country) s.set('country', country);
        if (maxPrice) s.set('maxPrice', maxPrice);
        if (hasAff) s.set('hasAff', 'true');
        if (hasTandem) s.set('tandem', 'true');
        if (indoorTunnel) s.set('indoorTunnel', 'true');
        if (isYearRound) s.set('isYearRound', 'true');
        s.set('lat', newLat);
        s.set('lon', newLon);
        s.set('radiusKm', newRadius);
        router.push(`/?${s.toString()}`);
      },
      error => {
        alert(
          'Unable to retrieve your location. Please enter coordinates manually.'
        );
        console.error('Geolocation error:', error);
      }
    );
  }

  return (
    <form
      onSubmit={applyFilters}
      className="flex flex-wrap items-end gap-3"
      role="search"
      aria-label="Filter dropzones by location, price, and features"
    >
      <div className="flex flex-col">
        <label htmlFor="search-query" className="text-xs text-zinc-500 mb-1">
          Search
        </label>
        <input
          id="search-query"
          value={q}
          onChange={e => setQ(e.target.value)}
          className="input focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Name, city, region"
          aria-describedby="search-help"
        />
        <div id="search-help" className="sr-only">
          Search for dropzones by name, city, or region
        </div>
      </div>

      <div className="flex flex-col">
        <label htmlFor="country-filter" className="text-xs text-zinc-500 mb-1">
          Country
        </label>
        <input
          id="country-filter"
          value={country}
          onChange={e => setCountry(e.target.value)}
          className="input focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="USA, Spain..."
          aria-describedby="country-help"
          list="country-list"
        />
        <datalist id="country-list">
          {countrySuggestions.map(c => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <div id="country-help" className="sr-only">
          Filter by country name
        </div>
      </div>

      <div className="flex flex-col">
        <label htmlFor="max-price" className="text-xs text-zinc-500 mb-1">
          Max Price
        </label>
        <input
          id="max-price"
          value={maxPrice}
          onChange={e => setMaxPrice(e.target.value)}
          className="input focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          type="number"
          min="0"
          aria-describedby="price-help"
        />
        <div id="price-help" className="sr-only">
          Maximum price filter in local currency
        </div>
      </div>

      <fieldset
        className="flex items-center gap-4"
        aria-labelledby="features-legend"
      >
        <legend id="features-legend" className="sr-only">
          Dropzone features
        </legend>

        <div className="flex items-center gap-2">
          <input
            id="tandem"
            checked={hasTandem}
            onChange={e => setHasTandem(e.target.checked)}
            type="checkbox"
            className="focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            aria-describedby="tandem-help"
          />
          <label htmlFor="tandem" className="text-sm cursor-pointer">
            Tandem Jumps
          </label>
          <div id="tandem-help" className="sr-only">
            Filter for dropzones offering tandem jumps
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            id="aff"
            checked={hasAff}
            onChange={e => setHasAff(e.target.checked)}
            type="checkbox"
            className="focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            aria-describedby="aff-help"
          />
          <label htmlFor="aff" className="text-sm cursor-pointer">
            AFF Training
          </label>
          <div id="aff-help" className="sr-only">
            Filter for dropzones offering Accelerated Freefall training
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            id="tunnel"
            checked={indoorTunnel}
            onChange={e => setIndoorTunnel(e.target.checked)}
            type="checkbox"
            className="focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            aria-describedby="tunnel-help"
          />
          <label htmlFor="tunnel" className="text-sm cursor-pointer">
            Indoor Tunnel
          </label>
          <div id="tunnel-help" className="sr-only">
            Filter for dropzones with indoor wind tunnels
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            id="year"
            checked={isYearRound}
            onChange={e => setIsYearRound(e.target.checked)}
            type="checkbox"
            className="focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            aria-describedby="year-help"
          />
          <label htmlFor="year" className="text-sm cursor-pointer">
            Year-round Operation
          </label>
          <div id="year-help" className="sr-only">
            Filter for dropzones operating throughout the year
          </div>
        </div>
      </fieldset>

      <fieldset
        className="flex items-end gap-3"
        aria-labelledby="location-legend"
      >
        <legend id="location-legend" className="sr-only">
          Location-based search
        </legend>

        <div className="flex flex-col">
          <label htmlFor="latitude" className="text-xs text-zinc-500 mb-1">
            Latitude
          </label>
          <input
            id="latitude"
            value={lat}
            onChange={e => setLat(e.target.value)}
            className="input focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            type="number"
            step="any"
            placeholder="e.g., 40.7128"
            aria-describedby="lat-help"
          />
          <div id="lat-help" className="sr-only">
            Latitude coordinate for location-based search
          </div>
        </div>

        <div className="flex flex-col">
          <label htmlFor="longitude" className="text-xs text-zinc-500 mb-1">
            Longitude
          </label>
          <input
            id="longitude"
            value={lon}
            onChange={e => setLon(e.target.value)}
            className="input focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            type="number"
            step="any"
            placeholder="e.g., -74.0060"
            aria-describedby="lon-help"
          />
          <div id="lon-help" className="sr-only">
            Longitude coordinate for location-based search
          </div>
        </div>

        <div className="flex flex-col">
          <label htmlFor="radius" className="text-xs text-zinc-500 mb-1">
            Radius (km)
          </label>
          <input
            id="radius"
            value={radiusKm}
            onChange={e => setRadiusKm(e.target.value)}
            className="input focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            type="number"
            min="1"
            placeholder="e.g., 100"
            aria-describedby="radius-help"
          />
          <div id="radius-help" className="sr-only">
            Search radius in kilometers from your location
          </div>
        </div>

        <button
          type="button"
          onClick={geolocate}
          className="inline-flex items-center justify-center rounded-md border px-3 py-2 text-sm shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
          aria-describedby="geolocation-help"
        >
          Use My Location
        </button>
        <div id="geolocation-help" className="sr-only">
          Automatically fill in your current coordinates
        </div>
      </fieldset>

      <div className="ml-auto flex gap-2">
        <button
          type="button"
          onClick={clearFilters}
          className="inline-flex items-center justify-center rounded-md border px-3 py-2 text-sm shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
          aria-label="Clear all filters and reset search"
        >
          Clear Filters
        </button>
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-md bg-blue-600 px-3 py-2 text-sm text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
          aria-label="Apply current filters to search results"
        >
          Apply Filters
        </button>
      </div>
    </form>
  );
}
