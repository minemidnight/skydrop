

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

    expect(dropzones).toEqual(mockDropzones);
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

  it('should throw a Response on API failure for dropzones', async () => {
    mockFetch({ error: 'Server Error' }, 500);

    await expect(async () => {
      const response = (await homeLoader({
        request: new Request('http://localhost/'),
        params: {},
        context: {},
      })) as any;

      const { collection } = response;
      // Accessing collection should throw in error cases
    }).rejects.toBeInstanceOf(Response);
  });
});
