'use client';

import dynamic from 'next/dynamic';

const SearchFilters = dynamic(() => import('./SearchFilters'), {
  ssr: false,
  loading: () => (
    <div className="flex flex-wrap items-end gap-3 p-4 rounded-md border bg-gray-50 text-gray-600">
      Loading filters...
    </div>
  ),
});

export default SearchFilters;
