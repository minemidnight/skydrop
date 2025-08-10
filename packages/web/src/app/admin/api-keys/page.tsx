import { Suspense } from 'react';

import ApiKeysTable from '@/components/admin/ApiKeysTable';
import CreateApiKeyButton from '@/components/admin/CreateApiKeyButton';

export default function AdminApiKeysPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">API Keys Management</h1>
          <p className="text-gray-600 mt-1">
            Manage partner API keys, monitor usage, and configure rate limits
          </p>
        </div>
        <CreateApiKeyButton />
      </div>

      <div className="bg-white rounded-lg shadow">
        <Suspense
          fallback={
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-500">Loading API keys...</p>
            </div>
          }
        >
          <ApiKeysTable />
        </Suspense>
      </div>

      <div className="mt-8 bg-blue-50 p-4 rounded-lg">
        <h3 className="text-lg font-medium mb-2">API Documentation</h3>
        <p className="text-gray-600 mb-4">
          Partners can access the following endpoints with their API keys:
        </p>
        <ul className="space-y-2 text-sm">
          <li>
            <code className="bg-gray-100 px-2 py-1 rounded">
              GET /api/v1/dropzones
            </code>{' '}
            - List dropzones with filtering and pagination
          </li>
          <li>
            <code className="bg-gray-100 px-2 py-1 rounded">
              GET /api/v1/dropzones/:id
            </code>{' '}
            - Get specific dropzone details
          </li>
        </ul>
        <div className="mt-4 p-3 bg-white rounded border">
          <h4 className="font-medium">Authentication</h4>
          <p className="text-sm text-gray-600 mt-1">
            Include the API key in the <code>X-API-Key</code> header or as a
            Bearer token in the
            <code>Authorization</code> header.
          </p>
        </div>
      </div>
    </div>
  );
}
