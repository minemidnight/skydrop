

import { createMockDropzone, mockFetch } from '@/test-utils';
import { loader as homeLoader } from '~/routes/home';

vi.mock('react-router-dom', async importOriginal => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    defer: (data: Record<string, unknown>) => ({
      data,
      json: () => Promise.resolve(data),
      text: () => Promise.resolve(JSON.stringify(data)),
    }),
  };
});

describe('Home Route Loader', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should fetch dropzones and markers and return them deferred', async () => {
    const mockDropzones = [createMockDropzone({ id: 'dz1' })];
    const mockApiResponse = { data: mockDropzones };

    mockFetch(mockApiResponse);

    const response = (await homeLoader({
      request: new Request('http://localhost/'),
      params: {},
      context: {},
    })) as any;

    const { collection, savedDropzoneIds } = response;
    const { dropzones, markers, error } = collection;
    expect(error).toBeNull();

    // Loader returns preview fields only, not full dropzone data
    expect(dropzones).toHaveLength(1);
    expect(dropzones[0]).toMatchObject({
      id: 'dz1',
      name: 'Test Dropzone',
      description: 'A test dropzone',
      country: 'United States',
      region: 'California',
      city: 'San Francisco',
      hasAff: true,
      isYearRound: true,
      indoorTunnel: false,
      priceTandem: 200,
    });

    expect(markers).toEqual([
      {
        id: 'dz1',
        name: 'Test Dropzone',
        latitude: 37.7749,
        longitude: -122.4194,
      },
    ]);

    // Verify fetch was called
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/dropzones')
    );
  });

  it('should return error in collection on API failure for dropzones', async () => {
    mockFetch({ error: 'Server Error' }, { status: 500, ok: false });

    const response = (await homeLoader({
      request: new Request('http://localhost/'),
      params: {},
      context: {},
    })) as any;

    const { collection } = response;
    const { dropzones, markers, error } = collection;

    // Loader returns error object instead of throwing
    expect(error).toBeTruthy();
    expect(error.status).toBe(500);
    // Loader may transform the error message
    expect(error.message).toBeTruthy();
    expect(dropzones).toEqual([]);
    expect(markers).toEqual([]);
  });
});
