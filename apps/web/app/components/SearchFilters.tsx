import { Button, Card, Input, Label, Switch } from '@skydrop/ui';
import { Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { useDebounce } from '~/lib/hooks';

export function SearchFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '');
  const debouncedQuery = useDebounce(query, 300);
  const debouncedMaxPrice = useDebounce(maxPrice, 500);

  const hasActiveFilters = Array.from(searchParams.keys()).some(
    key => key !== 'view' && searchParams.get(key)
  );

  // Effect to update search params when debounced query changes
  useEffect(() => {
    const currentQuery = searchParams.get('q') ?? '';
    if (debouncedQuery !== currentQuery) {
      setSearchParams(
        prev => {
          if (debouncedQuery) {
            prev.set('q', debouncedQuery);
          } else {
            prev.delete('q');
          }
          return prev;
        },
        { replace: true }
      );
    }
  }, [debouncedQuery, searchParams, setSearchParams]);

  // Effect to update search params when debounced price changes
  useEffect(() => {
    const currentPrice = searchParams.get('maxPrice') ?? '';
    if (debouncedMaxPrice !== currentPrice) {
      setSearchParams(
        prev => {
          if (debouncedMaxPrice) {
            prev.set('maxPrice', debouncedMaxPrice);
          } else {
            prev.delete('maxPrice');
          }
          return prev;
        },
        { replace: true }
      );
    }
  }, [debouncedMaxPrice, searchParams, setSearchParams]);

  // Handle switch toggle changes
  const handleSwitchChange = (name: string, checked: boolean) => {
    setSearchParams(
      prev => {
        if (checked) {
          prev.set(name, 'true');
        } else {
          prev.delete(name);
        }
        return prev;
      },
      { replace: true }
    );
  };

  const handleClear = () => {
    const newParams = new URLSearchParams();
    const view = searchParams.get('view');
    if (view) {
      newParams.set('view', view);
    }
    setQuery('');
    setMaxPrice('');
    setSearchParams(newParams, { replace: true });
  };

  return (
    <Card className="p-6">
      <div role="search">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="md:col-span-2 lg:col-span-1">
            <Label htmlFor="search-input">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                id="search-input"
                type="text"
                name="q"
                placeholder="Name, city, or region..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="maxPrice-input">Max Tandem Price (USD)</Label>
            <Input
              id="maxPrice-input"
              type="number"
              name="maxPrice"
              placeholder="e.g., 300"
              value={maxPrice}
              onChange={e => setMaxPrice(e.target.value)}
            />
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-gray-200 flex flex-wrap items-center gap-x-6 gap-y-4">
          <div className="flex items-center space-x-2">
            <Switch
              id="hasAff"
              name="hasAff"
              checked={searchParams.get('hasAff') === 'true'}
              onCheckedChange={checked => handleSwitchChange('hasAff', checked)}
            />
            <Label htmlFor="hasAff">AFF Program</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Switch
              id="isYearRound"
              name="isYearRound"
              checked={searchParams.get('isYearRound') === 'true'}
              onCheckedChange={checked => handleSwitchChange('isYearRound', checked)}
            />
            <Label htmlFor="isYearRound">Open Year-Round</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Switch
              id="indoorTunnel"
              name="indoorTunnel"
              checked={searchParams.get('indoorTunnel') === 'true'}
              onCheckedChange={checked => handleSwitchChange('indoorTunnel', checked)}
            />
            <Label htmlFor="indoorTunnel">Indoor Tunnel</Label>
          </div>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              className="ml-auto"
              onClick={handleClear}
            >
              <X className="h-4 w-4 mr-2" />
              Clear Filters
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
