import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';

import { createMockDropzone, resetMocks } from '@/test-utils';
import { loader as countryLoader } from '~/routes/country.$country';
import { loader as homeLoader } from '~/routes/home';

type HomeLoaderData = Awaited<ReturnType<typeof homeLoader>>;
type CountryLoaderData = Awaited<ReturnType<typeof countryLoader>>;

const API_URL = 'https://api.local.skydrop.zone:47281';

vi.mock('~/lib/auth', async importOriginal => {
  const actual = await importOriginal<typeof import('~/lib/auth')>();
  return {
    ...actual,
    getSession: vi.fn().mockResolvedValue({ user: null }),
  };
});

describe('Dropzone loader integration', () => {
  beforeEach(() => {
    resetMocks();
    vi.stubEnv('VITE_API_URL', API_URL);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    resetMocks();
  });

  it('returns dropzones and markers for the home loader', async () => {
    const dropzones = [
      createMockDropzone({ id: 'dz-1', name: 'Alpha Airfield' }),
      createMockDropzone({ id: 'dz-2', name: 'Bravo Base' }),
    ];

    const response = {
      ok: true,
      status: 200,
      json: vi
        .fn()
        .mockResolvedValue({ data: dropzones, meta: { total: 2, limit: 1000, offset: 0, hasMore: false } }),
    } as unknown as Response;

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

    const request = new Request('http://localhost/?limit=1');
    const data = (await homeLoader({ request, params: {}, context: {} })) as HomeLoaderData;

    expect(data.collection.error).toBeNull();
    expect(data.collection.dropzones).toHaveLength(1);
    expect(data.collection.dropzones[0]?.id).toBe('dz-1');
    expect(data.collection.markers).toHaveLength(2);
    expect(data.collection.meta).toEqual({ total: 2, limit: 1, offset: 0, hasMore: true });
    expect(data.savedDropzoneIds).toEqual([]);
  });

  it('surfaces API errors instead of throwing', async () => {
    const response = {
      ok: false,
      status: 404,
      json: vi.fn().mockResolvedValue({ error: 'Not Found' }),
    } as unknown as Response;

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

    const request = new Request('http://localhost/');
    const data = (await homeLoader({ request, params: {}, context: {} })) as HomeLoaderData;

    expect(data.collection.error).toEqual({ status: 404, message: 'Not Found' });
    expect(data.collection.dropzones).toEqual([]);
    expect(data.collection.markers).toEqual([]);
  });

  it('marks invalid payloads as errors', async () => {
    const response = {
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({ data: [{ id: 'broken' }] }),
    } as unknown as Response;

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

    const request = new Request('http://localhost/');
    const data = (await homeLoader({ request, params: {}, context: {} })) as HomeLoaderData;

    expect(data.collection.error).toEqual({
      status: 500,
      message: 'Invalid dropzone data received',
    });
    expect(data.collection.dropzones).toEqual([]);
    expect(data.collection.markers).toEqual([]);
  });

  it('captures network failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network down')));

    const request = new Request('http://localhost/');
    const data = (await homeLoader({ request, params: {}, context: {} })) as HomeLoaderData;

    expect(data.collection.error).toEqual({ status: 0, message: 'Network down' });
    expect(data.collection.dropzones).toEqual([]);
    expect(data.collection.markers).toEqual([]);
  });

  it('works for country loaders with derived filters', async () => {
    const dropzones = [createMockDropzone({ id: 'dz-country', country: 'France', name: 'Chamonix Sky' })];

    const response = {
      ok: true,
      status: 200,
      json: vi
        .fn()
        .mockResolvedValue({ data: dropzones, meta: { total: 1, limit: 1000, offset: 0, hasMore: false } }),
    } as unknown as Response;

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

    const request = new Request('http://localhost/');
    const data = (await countryLoader({
      request,
      params: { country: 'france' },
      context: {},
    })) as CountryLoaderData;

    expect(data.collection.error).toBeNull();
    expect(data.collection.dropzones[0]?.country).toBe('France');
    expect(data.collection.markers).toHaveLength(1);
  });
});
