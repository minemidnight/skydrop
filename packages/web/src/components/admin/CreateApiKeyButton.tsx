'use client';

import { useState } from 'react';

interface CreateApiKeyForm {
  name: string;
  partnerEmail: string;
  partnerId: string;
  rateLimitPerMinute: number;
  rateLimitPerHour: number;
  rateLimitPerDay: number;
  allowedEndpoints: string[];
  notes: string;
  expiresAt: string;
}

export default function CreateApiKeyButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [form, setForm] = useState<CreateApiKeyForm>({
    name: '',
    partnerEmail: '',
    partnerId: '',
    rateLimitPerMinute: 60,
    rateLimitPerHour: 1000,
    rateLimitPerDay: 10000,
    allowedEndpoints: [],
    notes: '',
    expiresAt: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        ...form,
        partnerId: form.partnerId || undefined,
        partnerEmail: form.partnerEmail || undefined,
        notes: form.notes || undefined,
        expiresAt: form.expiresAt || undefined,
        allowedEndpoints:
          form.allowedEndpoints.length > 0 ? form.allowedEndpoints : undefined,
      };

      const response = await fetch('/api/admin/api-keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        setCreatedKey(data.apiKey);
        // Reset form
        setForm({
          name: '',
          partnerEmail: '',
          partnerId: '',
          rateLimitPerMinute: 60,
          rateLimitPerHour: 1000,
          rateLimitPerDay: 10000,
          allowedEndpoints: [],
          notes: '',
          expiresAt: '',
        });
      } else {
        const error = await response.json();
        alert(`Failed to create API key: ${error.error}`);
      }
    } catch (error) {
      console.error('Error creating API key:', error);
      alert('Error creating API key');
    } finally {
      setLoading(false);
    }
  };

  const handleEndpointChange = (value: string) => {
    const endpoints = value.split('\n').filter(line => line.trim() !== '');
    setForm({ ...form, allowedEndpoints: endpoints });
  };

  const closeModal = () => {
    setIsOpen(false);
    setCreatedKey(null);
    window.location.reload(); // Refresh to show new key in table
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 flex items-center gap-2"
      >
        <span>+</span>
        Create API Key
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            {createdKey ? (
              <div className="p-6">
                <h2 className="text-xl font-bold mb-4">
                  API Key Created Successfully!
                </h2>
                <div className="bg-green-50 p-4 rounded-lg mb-4">
                  <p className="text-sm text-green-800 mb-2">
                    <strong>Important:</strong> Please copy this API key now.
                    You won&apos;t be able to see it again.
                  </p>
                  <div className="bg-white p-3 rounded border font-mono text-sm break-all">
                    {createdKey}
                  </div>
                  <button
                    onClick={() => navigator.clipboard.writeText(createdKey)}
                    className="mt-2 text-sm bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                  >
                    Copy to Clipboard
                  </button>
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={closeModal}
                    className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6">
                <h2 className="text-xl font-bold mb-4">Create New API Key</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                      className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Production API Key"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Partner Email
                    </label>
                    <input
                      type="email"
                      value={form.partnerEmail}
                      onChange={e =>
                        setForm({ ...form, partnerEmail: e.target.value })
                      }
                      className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="partner@example.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Partner ID
                    </label>
                    <input
                      type="text"
                      value={form.partnerId}
                      onChange={e =>
                        setForm({ ...form, partnerId: e.target.value })
                      }
                      className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Optional partner identifier"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Expires At
                    </label>
                    <input
                      type="datetime-local"
                      value={form.expiresAt}
                      onChange={e =>
                        setForm({ ...form, expiresAt: e.target.value })
                      }
                      className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <h3 className="text-lg font-medium mb-2">Rate Limits</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Per Minute
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="1000"
                        value={form.rateLimitPerMinute}
                        onChange={e =>
                          setForm({
                            ...form,
                            rateLimitPerMinute: parseInt(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Per Hour
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="10000"
                        value={form.rateLimitPerHour}
                        onChange={e =>
                          setForm({
                            ...form,
                            rateLimitPerHour: parseInt(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Per Day
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="100000"
                        value={form.rateLimitPerDay}
                        onChange={e =>
                          setForm({
                            ...form,
                            rateLimitPerDay: parseInt(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1">
                    Allowed Endpoints
                  </label>
                  <textarea
                    value={form.allowedEndpoints.join('\n')}
                    onChange={e => handleEndpointChange(e.target.value)}
                    placeholder="Leave empty for all endpoints, or specify patterns (one per line):
/api/v1/dropzones
/api/v1/dropzones/*
*"
                    rows={4}
                    className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Use * for wildcard matching. Leave empty to allow all
                    endpoints.
                  </p>
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1">
                    Notes
                  </label>
                  <textarea
                    value={form.notes}
                    onChange={e => setForm({ ...form, notes: e.target.value })}
                    placeholder="Optional notes about this API key"
                    rows={2}
                    className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 border rounded hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                  >
                    {loading ? 'Creating...' : 'Create API Key'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
