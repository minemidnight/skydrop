'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import DropzoneCardWithCurrency from './DropzoneCardWithCurrency';

interface Dropzone {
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
}

interface PaginationInfo {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export default function PaginatedDropzoneList() {
  const [dropzones, setDropzones] = useState<Dropzone[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  const searchParams = useSearchParams();

  // Fetch dropzones with current filters and pagination
  const fetchDropzones = async (page: number = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams(searchParams.toString());
      params.set('page', page.toString());
      params.set('limit', '20');

      const response = await fetch(`/api/dropzones/list?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setDropzones(data.dropzones);
        setPagination(data.pagination);
        setCurrentPage(page);
      }
    } catch (error) {
      console.error('Failed to fetch dropzones:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch on mount and when search params change
  useEffect(() => {
    fetchDropzones(1);
  }, [searchParams]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && pagination && newPage <= pagination.totalPages) {
      fetchDropzones(newPage);
    }
  };

  const PaginationControls = () => {
    if (!pagination || pagination.totalPages <= 1) return null;

    const pages = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    const endPage = Math.min(
      pagination.totalPages,
      startPage + maxVisiblePages - 1
    );

    // Adjust start page if we're near the end
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return (
      <div className="flex items-center justify-center gap-2 mt-6">
        <button
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={!pagination.hasPrevPage || loading}
          className="px-3 py-1 text-sm border rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Previous
        </button>

        {startPage > 1 && (
          <>
            <button
              onClick={() => handlePageChange(1)}
              className="px-3 py-1 text-sm border rounded hover:bg-gray-50"
            >
              1
            </button>
            {startPage > 2 && <span className="px-2">...</span>}
          </>
        )}

        {pages.map(page => (
          <button
            key={page}
            onClick={() => handlePageChange(page)}
            disabled={loading}
            className={`px-3 py-1 text-sm border rounded ${
              page === currentPage
                ? 'bg-blue-500 text-white border-blue-500'
                : 'hover:bg-gray-50'
            } disabled:opacity-50`}
          >
            {page}
          </button>
        ))}

        {endPage < pagination.totalPages && (
          <>
            {endPage < pagination.totalPages - 1 && (
              <span className="px-2">...</span>
            )}
            <button
              onClick={() => handlePageChange(pagination.totalPages)}
              className="px-3 py-1 text-sm border rounded hover:bg-gray-50"
            >
              {pagination.totalPages}
            </button>
          </>
        )}

        <button
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={!pagination.hasNextPage || loading}
          className="px-3 py-1 text-sm border rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>
    );
  };

  return (
    <div>
      {loading && dropzones.length === 0 && (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-500">Loading dropzones...</p>
        </div>
      )}

      {pagination && (
        <div className="mb-4 text-sm text-gray-600">
          Showing {dropzones.length} of {pagination.totalCount} dropzones
          {pagination.totalCount > pagination.limit && (
            <span>
              {' '}
              (Page {pagination.page} of {pagination.totalPages})
            </span>
          )}
        </div>
      )}

      <div className="space-y-3 relative">
        {loading && dropzones.length > 0 && (
          <div className="absolute inset-0 bg-white/75 dark:bg-zinc-900/50 flex items-center justify-center z-10 rounded-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        )}

        {dropzones.map(dz => (
          <DropzoneCardWithCurrency
            key={dz.id}
            id={dz.id}
            name={dz.name}
            country={dz.country}
            city={dz.city}
            region={dz.region}
            priceTandem={dz.priceTandem}
            priceAff={dz.priceAff}
            website={dz.website}
            currency={dz.currency}
            rating={dz.rating}
            reviewCount={dz.reviewCount}
            verified={dz.verified}
          />
        ))}
      </div>

      {dropzones.length === 0 && !loading && (
        <div className="text-center py-8">
          <p className="text-gray-500">
            No dropzones found matching your criteria.
          </p>
        </div>
      )}

      <PaginationControls />
    </div>
  );
}
