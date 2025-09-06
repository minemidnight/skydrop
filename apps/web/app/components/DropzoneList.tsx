import { Inbox } from 'lucide-react';

import { DropzoneCard } from './DropzoneCard';

interface Dropzone {
  id: string;
  name: string;
  description: string;
  country: string;
  region: string;
  city: string | null;
  hasAff: boolean;
  isYearRound: boolean;
}

interface DropzoneListProps {
  dropzones: Dropzone[];
  savedDropzoneIds: string[];
}

export function DropzoneList({
  dropzones,
  savedDropzoneIds,
}: DropzoneListProps) {
  if (dropzones.length === 0) {
    return (
      <main className="text-center py-16">
        <Inbox
          className="mx-auto h-12 w-12 text-gray-400"
          role="img"
          aria-label="No dropzones found"
        />
        <h3 className="mt-2 text-sm font-semibold text-gray-900">
          No dropzones found
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          Try adjusting your search filters to find what you're looking for.
        </p>
      </main>
    );
  }

  return (
    <main className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">
        Found {dropzones.length} dropzone{dropzones.length !== 1 ? 's' : ''}
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" role="grid">
        {dropzones.map(dropzone => (
          <DropzoneCard
            key={dropzone.id}
            dropzone={dropzone}
            isInitiallySaved={savedDropzoneIds.includes(dropzone.id)}
          />
        ))}
      </div>
    </main>
  );
}

export function DropzoneListSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-7 bg-gray-200 rounded w-1/3" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-48 bg-gray-200 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
