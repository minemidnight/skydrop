import SearchFilters from '@/components/SearchFilters';
import PaginatedDropzoneList from '@/components/PaginatedDropzoneList';
import { Suspense } from 'react';

export default function DirectoryPage() {
  return (
    <div className="container mx-auto max-w-6xl px-4 py-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Directory</h1>
        <p className="text-sm text-zinc-600">
          Filter and explore dropzones worldwide.
        </p>
      </header>

      <section className="mb-6">
        <Suspense fallback={<div>Loading filters...</div>}>
          <SearchFilters />
        </Suspense>
      </section>

      <section>
        <Suspense fallback={<div>Loading dropzones...</div>}>
          <PaginatedDropzoneList />
        </Suspense>
      </section>
    </div>
  );
}
