import { Button, Card, Input, Label, Switch } from '@skydrop/ui';
import { Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Form, useSearchParams, useSubmit } from 'react-router-dom';

import { useDebounce } from '~/lib/hooks';

export function SearchFilters() {
  const [searchParams] = useSearchParams();
  const submit = useSubmit();

  // Local state for the text input to allow for smooth typing before debouncing.
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  // Local state for switches to control their values
  const [hasAff, setHasAff] = useState(searchParams.get('hasAff') === 'true');
  const [isYearRound, setIsYearRound] = useState(
    searchParams.get('isYearRound') === 'true'
  );
  const [indoorTunnel, setIndoorTunnel] = useState(
    searchParams.get('indoorTunnel') === 'true'
  );

  // Effect to trigger submission when the debounced search query changes.
  useEffect(() => {
    const newSearchParams = new URLSearchParams(searchParams);
    if (debouncedSearchQuery) {
      newSearchParams.set('q', debouncedSearchQuery);
    } else {
      newSearchParams.delete('q');
    }
    // Only submit if the debounced value is different from the URL state
    if (newSearchParams.get('q') !== searchParams.get('q')) {
      submit(newSearchParams, { replace: true });
    }
  }, [debouncedSearchQuery, submit, searchParams]);

  // For checkboxes and other inputs, we can submit immediately.
  const handleImmediateSubmit = (form: HTMLFormElement) => {
    submit(form, { replace: true });
  };

  const hasActiveFilters =
    Boolean(searchParams.has('q')) ||
    Boolean(searchParams.has('maxPrice')) ||
    Boolean(searchParams.has('hasAff')) ||
    Boolean(searchParams.has('isYearRound')) ||
    Boolean(searchParams.has('indoorTunnel'));

  return (
    <Card className="p-6">
      <Form
        role="search"
        onChange={e => {
          // We only want immediate submission for non-text inputs
          if (
            e.target instanceof HTMLInputElement &&
            e.target.type !== 'text' &&
            e.target.type !== 'number'
          ) {
            handleImmediateSubmit(e.currentTarget);
          }
        }}
        // Handle submission for the price input on blur
        onBlur={e => {
          if (
            e.target instanceof HTMLInputElement &&
            e.target.type === 'number'
          ) {
            handleImmediateSubmit(e.currentTarget);
          }
        }}
      >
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
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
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
              defaultValue={searchParams.get('maxPrice') ?? ''}
            />
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-gray-200 flex flex-wrap items-center gap-x-6 gap-y-4">
          <div className="flex items-center space-x-2">
            <Switch
              id="hasAff"
              name="hasAff"
              value="true"
              checked={hasAff}
              onCheckedChange={checked => {
                setHasAff(checked);
                const newSearchParams = new URLSearchParams(searchParams);
                if (checked) {
                  newSearchParams.set('hasAff', 'true');
                } else {
                  newSearchParams.delete('hasAff');
                }
                submit(newSearchParams, { replace: true });
              }}
            />
            <Label htmlFor="hasAff">AFF Program</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Switch
              id="isYearRound"
              name="isYearRound"
              value="true"
              checked={isYearRound}
              onCheckedChange={checked => {
                setIsYearRound(checked);
                const newSearchParams = new URLSearchParams(searchParams);
                if (checked) {
                  newSearchParams.set('isYearRound', 'true');
                } else {
                  newSearchParams.delete('isYearRound');
                }
                submit(newSearchParams, { replace: true });
              }}
            />
            <Label htmlFor="isYearRound">Open Year-Round</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Switch
              id="indoorTunnel"
              name="indoorTunnel"
              value="true"
              checked={indoorTunnel}
              onCheckedChange={checked => {
                setIndoorTunnel(checked);
                const newSearchParams = new URLSearchParams(searchParams);
                if (checked) {
                  newSearchParams.set('indoorTunnel', 'true');
                } else {
                  newSearchParams.delete('indoorTunnel');
                }
                submit(newSearchParams, { replace: true });
              }}
            />
            <Label htmlFor="indoorTunnel">Indoor Tunnel</Label>
          </div>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              className="ml-auto"
              onClick={() => {
                // Clear the search input state and switch states
                setSearchQuery('');
                setHasAff(false);
                setIsYearRound(false);
                setIndoorTunnel(false);
                submit(new URLSearchParams(), { replace: true });
              }}
            >
              <X className="h-4 w-4 mr-2" />
              Clear Filters
            </Button>
          )}
        </div>
      </Form>
    </Card>
  );
}
