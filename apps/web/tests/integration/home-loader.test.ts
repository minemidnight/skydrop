import { defer } from 'react-router-dom';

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
    })) as ReturnType<typeof defer>;

    const data = response.data as any;

    // Check that the loader returns promises
    expect(data.dropzones).toBeInstanceOf(Promise);
    expect(data.markers).toBeInstanceOf(Promise);

    // Resolve the promises to check their content
    const resolvedDropzones = await data.dropzones;
    const resolvedMarkers = await data.markers;

    expect(resolvedDropzones).toEqual(mockDropzones);
    expect(resolvedMarkers).toEqual([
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

  it('should throw a Response on API failure for dropzones', async () => {
    mockFetch({ error: 'Server Error' }, 500);

    const response = (await homeLoader({
      request: new Request('http://localhost/'),
      params: {},
      context: {},
    })) as ReturnType<typeof defer>;

    const data = response.data as { dropzones: Promise<unknown> };

    await expect(data.dropzones).rejects.toBeInstanceOf(Response);
  });
});
