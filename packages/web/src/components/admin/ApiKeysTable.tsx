'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface ApiKeyStats {
  requestsLast7Days: number;
  avgResponseTime: number | null;
  errorRate: number;
}

interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  partnerId?: string;
  partnerEmail?: string;
  rateLimitPerDay: number;
  totalRequests: number;
  lastUsedAt?: string;
  isActive: boolean;
  createdAt: string;
  expiresAt?: string;
  stats: ApiKeyStats;
}

interface Pagination {
  page: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export default function ApiKeysTable() {
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchApiKeys = async (page = 1) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/api-keys?page=${page}&limit=10`);
      if (response.ok) {
        const data = await response.json();
        setApiKeys(data.apiKeys);
        setPagination(data.pagination);
      } else {
        console.error('Failed to fetch API keys');
      }
    } catch (error) {
      console.error('Error fetching API keys:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApiKeys(currentPage);
  }, [currentPage]);

  const handleToggleActive = async (id: string, isActive: boolean) => {
    try {
      const response = await fetch(`/api/admin/api-keys/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isActive: !isActive }),
      });

      if (response.ok) {
        await fetchApiKeys(currentPage);
      } else {
        alert('Failed to update API key status');
      }
    } catch (error) {
      console.error('Error toggling API key status:', error);
      alert('Error updating API key status');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = (isActive: boolean, expiresAt?: string) => {
    if (!isActive) {
      return (
        <span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded">
          Inactive
        </span>
      );
    }
    if (expiresAt && new Date(expiresAt) < new Date()) {
      return (
        <span className="px-2 py-1 text-xs bg-orange-100 text-orange-800 rounded">
          Expired
        </span>
      );
    }
    return (
      <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">
        Active
      </span>
    );
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-2 text-gray-500">Loading API keys...</p>
      </div>
    );
  }

  if (apiKeys.length === 0) {
    return (
      <div className="p-8 text-center">
        <p className="text-gray-500">No API keys found.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Name / Partner
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Key
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Usage (7d)
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rate Limits
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Last Used
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {apiKeys.map(key => (
              <tr key={key.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      {key.name}
                    </div>
                    {key.partnerEmail && (
                      <div className="text-sm text-gray-500">
                        {key.partnerEmail}
                      </div>
                    )}
                    {key.partnerId && (
                      <div className="text-xs text-gray-400">
                        ID: {key.partnerId}
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-mono text-gray-900">
                    {key.keyPrefix}...
                  </div>
                  <div className="text-xs text-gray-500">
                    Created {formatDate(key.createdAt)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <div className="text-gray-900">
                    {key.stats.requestsLast7Days.toLocaleString()} requests
                  </div>
                  {key.stats.avgResponseTime && (
                    <div className="text-gray-500">
                      {Math.round(key.stats.avgResponseTime)}ms avg
                    </div>
                  )}
                  {key.stats.errorRate > 0 && (
                    <div className="text-red-600">
                      {key.stats.errorRate.toFixed(1)}% errors
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  <div>{key.rateLimitPerDay.toLocaleString()}/day</div>
                  <div className="text-xs">
                    {key.totalRequests.toLocaleString()} total
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {getStatusBadge(key.isActive, key.expiresAt)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {key.lastUsedAt ? formatDateTime(key.lastUsedAt) : 'Never'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="flex items-center justify-end space-x-2">
                    <Link
                      href={`/admin/api-keys/${key.id}`}
                      className="text-blue-600 hover:text-blue-900 text-sm"
                    >
                      Details
                    </Link>
                    <button
                      onClick={() => handleToggleActive(key.id, key.isActive)}
                      className={`text-sm ${
                        key.isActive
                          ? 'text-red-600 hover:text-red-900'
                          : 'text-green-600 hover:text-green-900'
                      }`}
                    >
                      {key.isActive ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Showing {apiKeys.length} of {pagination.totalCount} API keys
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={!pagination.hasPrevPage}
              className="px-3 py-1 text-sm border rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="px-3 py-1 text-sm">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={!pagination.hasNextPage}
              className="px-3 py-1 text-sm border rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
