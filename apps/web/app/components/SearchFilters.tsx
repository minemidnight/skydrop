import { Button, Card, Input, Label, Switch } from '@skydrop/ui';
import { Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Form, useSearchParams, useSubmit } from 'react-router-dom';

import { useDebounce } from '~/lib/hooks';

export function SearchFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const submit = useSubmit();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const debouncedQuery = useDebounce(query, 300);

  const hasActiveFilters = Array.from(searchParams.keys()).some(
    key => key !== 'view' && searchParams.get(key)
  );

  // Effect to submit form when debounced query changes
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

  // Handle immediate changes for switches and price
  const handleImmediateChange = (form: HTMLFormElement) => {
    submit(form, { replace: true });
  };

  const handleClear = () => {
    const newParams = new URLSearchParams();
    const view = searchParams.get('view');
    if (view) {
      newParams.set('view', view);
    }
    setQuery('');
    setSearchParams(newParams, { replace: true });
  };

  return (
    <Card className="p-6">
      <Form
        role="search"
        onChange={e => {
          if ((e.target as any).name !== 'q') {
            handleImmediateChange(e.currentTarget);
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
              defaultValue={searchParams.get('maxPrice') ?? ''}
              onBlur={e => handleImmediateChange(e.currentTarget.form!)}
            />
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-gray-200 flex flex-wrap items-center gap-x-6 gap-y-4">
          <div className="flex items-center space-x-2">
            <Switch
              id="hasAff"
              name="hasAff"
              value="true"
              checked={searchParams.get('hasAff') === 'true'}
              onCheckedChange={() =>
                handleImmediateChange(
                  document.querySelector('form[role="search"]')!
                )
              }
            />
            <Label htmlFor="hasAff">AFF Program</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Switch
              id="isYearRound"
              name="isYearRound"
              value="true"
              checked={searchParams.get('isYearRound') === 'true'}
              onCheckedChange={() =>
                handleImmediateChange(
                  document.querySelector('form[role="search"]')!
                )
              }
            />
            <Label htmlFor="isYearRound">Open Year-Round</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Switch
              id="indoorTunnel"
              name="indoorTunnel"
              value="true"
              checked={searchParams.get('indoorTunnel') === 'true'}
              onCheckedChange={() =>
                handleImmediateChange(
                  document.querySelector('form[role="search"]')!
                )
              }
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
      </Form>
    </Card>
  );
}
