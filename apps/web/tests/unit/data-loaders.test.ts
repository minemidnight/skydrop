import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { createMockDropzone } from '../../../../tests/utils/unit-test-helpers';

import {
  clearDropzoneCollectionCache,
  loadDropzoneCollection,
} from '~/lib/data-loaders';


vi.mock('~/lib/env', () => ({
  env: {
    VITE_API_URL: 'https://api.example.com',
  },
}));

describe('loadDropzoneCollection', () => {
  beforeEach(() => {
    clearDropzoneCollectionCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('returns parsed dropzones and markers and caches the response', async () => {
    const firstDropzone = createMockDropzone({ id: 'dz-1', name: 'Alpha Dropzone' });
    const secondDropzone = createMockDropzone({ id: 'dz-2', name: 'Bravo Dropzone' });

    const responsePayload = {
      data: [firstDropzone, secondDropzone],
      meta: { total: 2, limit: 1000, offset: 0, hasMore: false },
    };

    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue(responsePayload),
    } as unknown as Response);

    vi.stubGlobal('fetch', fetchSpy);

    const params = new URLSearchParams([
      ['limit', '1'],
      ['view', 'map'],
      ['country', 'United States'],
    ]);

    const result = await loadDropzoneCollection(params);
    const cachedResult = await loadDropzoneCollection(params);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [requestUrl] = fetchSpy.mock.calls[0] as [string];
    const url = new URL(requestUrl);
    expect(url.searchParams.get('limit')).toBe('1000');
    expect(url.searchParams.get('offset')).toBe('0');
    expect(url.searchParams.has('view')).toBe(false);

    expect(result.error).toBeNull();
    expect(result.dropzones).toHaveLength(1);
    expect(result.dropzones[0]?.id).toBe('dz-1');
    expect(result.markers).toHaveLength(2);
    expect(result.meta).toEqual({ total: 2, limit: 1, offset: 0, hasMore: true });

    expect(cachedResult.error).toBeNull();
    expect(cachedResult.dropzones[0]?.id).toBe(result.dropzones[0]?.id);
  });

  it('surfaces API errors without throwing', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
      json: vi.fn().mockResolvedValue({ error: 'Upstream unavailable' }),
    } as unknown as Response);

    vi.stubGlobal('fetch', fetchSpy);

    const result = await loadDropzoneCollection(new URLSearchParams());

    expect(result.error).toEqual({ status: 502, message: 'Upstream unavailable' });
    expect(result.dropzones).toEqual([]);
    expect(result.markers).toEqual([]);
    expect(result.meta).toEqual({ total: 0, limit: 20, offset: 0, hasMore: false });
  });

  it('captures network failures as error states', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network down')));

    const result = await loadDropzoneCollection(new URLSearchParams());

    expect(result.error).toEqual({ status: 0, message: 'Network down' });
    expect(result.dropzones).toEqual([]);
    expect(result.markers).toEqual([]);
    expect(result.meta).toEqual({ total: 0, limit: 20, offset: 0, hasMore: false });
  });
});
