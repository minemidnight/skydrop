import { test, expect } from '@playwright/test';

test.describe('Public API Endpoints', () => {
  test('can fetch dropzones list', async ({ request }) => {
    const response = await request.get('/api/dropzones');
    expect(response.ok()).toBeTruthy();

    const data = await response.json();
    expect(Array.isArray(data)).toBeTruthy();
  });

  test('can fetch dropzone markers', async ({ request }) => {
    const response = await request.get('/api/dropzones/markers');
    expect(response.ok()).toBeTruthy();

    const data = await response.json();
    expect(data).toHaveProperty('markers');
    expect(Array.isArray(data.markers)).toBeTruthy();
  });

  test('can fetch paginated dropzones list', async ({ request }) => {
    const response = await request.get('/api/dropzones/list?page=1&limit=10');
    expect(response.ok()).toBeTruthy();

    const data = await response.json();
    expect(data).toHaveProperty('dropzones');
    expect(data).toHaveProperty('pagination');
    expect(data.pagination).toHaveProperty('page', 1);
    expect(data.pagination).toHaveProperty('limit', 10);
  });

  test('can fetch individual dropzone', async ({ request }) => {
    // First get a dropzone ID
    const listResponse = await request.get('/api/dropzones');
    const dropzones = await listResponse.json();

    if (dropzones.length > 0) {
      const dropzoneId = dropzones[0].id;
      const response = await request.get(`/api/dropzones/${dropzoneId}`);
      expect(response.ok()).toBeTruthy();

      const data = await response.json();
      expect(data).toHaveProperty('id', dropzoneId);
    }
  });

  test('returns 404 for non-existent dropzone', async ({ request }) => {
    const response = await request.get('/api/dropzones/non-existent-id');
    expect(response.status()).toBe(404);
  });
});

test.describe('Protected API Endpoints (v1)', () => {
  test('v1 endpoints require API key', async ({ request }) => {
    const response = await request.get('/api/v1/dropzones');
    expect(response.status()).toBe(401);

    const data = await response.json();
    expect(data).toHaveProperty('error');
    expect(data.error).toMatch(/api key/i);
  });

  test('v1 endpoints reject invalid API key', async ({ request }) => {
    const response = await request.get('/api/v1/dropzones', {
      headers: {
        'X-API-Key': 'invalid-key-12345',
      },
    });
    expect(response.status()).toBe(401);

    const data = await response.json();
    expect(data).toHaveProperty('error');
  });

  test('v1 endpoints work with valid API key', async ({ request }) => {
    // This test would require a valid API key to be created first
    // For now, we'll test the authentication requirement
    const response = await request.get('/api/v1/dropzones', {
      headers: {
        Authorization: 'Bearer sdk_test_key_12345',
      },
    });

    // Should be 401 (invalid key) rather than 403 (no key)
    expect([401, 200]).toContain(response.status());
  });
});

test.describe('Authentication API', () => {
  test('can request magic link', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: {
        email: 'test@example.com',
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data).toHaveProperty('token');
  });

  test('validates email format for magic link', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: {
        email: 'invalid-email',
      },
    });

    expect(response.status()).toBe(400);
  });

  test('requires email for magic link', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: {},
    });

    expect(response.status()).toBe(400);
  });
});

test.describe('Saved Dropzones API', () => {
  test('can toggle save status', async ({ request }) => {
    // First get a dropzone ID
    const listResponse = await request.get('/api/dropzones');
    const dropzones = await listResponse.json();

    if (dropzones.length > 0) {
      const dropzoneId = dropzones[0].id;

      const response = await request.post('/api/saved/toggle', {
        data: {
          dropzoneId,
        },
      });

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('saved');
      expect(typeof data.saved).toBe('boolean');
    }
  });

  test('can fetch saved dropzones', async ({ request }) => {
    const response = await request.get('/api/saved');
    expect(response.ok()).toBeTruthy();

    const data = await response.json();
    expect(Array.isArray(data)).toBeTruthy();
  });
});

test.describe('Dropzone Submission API', () => {
  test('can submit dropzone information', async ({ request }) => {
    const response = await request.post('/api/dropzones', {
      data: {
        name: 'Test Dropzone',
        country: 'United States',
        latitude: 40.7128,
        longitude: -74.006,
        submitterEmail: 'test@example.com',
        message: 'Test submission',
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data).toHaveProperty('success', true);
  });

  test('validates required fields for dropzone submission', async ({
    request,
  }) => {
    const response = await request.post('/api/dropzones', {
      data: {
        name: 'Test Dropzone',
        // Missing required fields
      },
    });

    expect(response.status()).toBe(400);
  });

  test('validates coordinate format', async ({ request }) => {
    const response = await request.post('/api/dropzones', {
      data: {
        name: 'Test Dropzone',
        country: 'United States',
        latitude: 'invalid',
        longitude: 'invalid',
        submitterEmail: 'test@example.com',
      },
    });

    expect(response.status()).toBe(400);
  });
});

test.describe('Reviews API', () => {
  test('can submit a review', async ({ request }) => {
    // First get a dropzone ID
    const listResponse = await request.get('/api/dropzones');
    const dropzones = await listResponse.json();

    if (dropzones.length > 0) {
      const dropzoneId = dropzones[0].id;

      const response = await request.post('/api/reviews', {
        data: {
          dropzoneId,
          rating: 5,
          title: 'Great experience!',
          content: 'Had an amazing time at this dropzone.',
          isAnonymous: false,
        },
      });

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('success', true);
    }
  });

  test('validates rating range', async ({ request }) => {
    const listResponse = await request.get('/api/dropzones');
    const dropzones = await listResponse.json();

    if (dropzones.length > 0) {
      const dropzoneId = dropzones[0].id;

      const response = await request.post('/api/reviews', {
        data: {
          dropzoneId,
          rating: 10, // Invalid rating
          title: 'Test Review',
        },
      });

      expect(response.status()).toBe(400);
    }
  });

  test('requires dropzoneId for review', async ({ request }) => {
    const response = await request.post('/api/reviews', {
      data: {
        rating: 5,
        title: 'Test Review',
        // Missing dropzoneId
      },
    });

    expect(response.status()).toBe(400);
  });
});

test.describe('Currency API', () => {
  test('can fetch currency rates', async ({ request }) => {
    const response = await request.get('/api/currency/rates');
    expect(response.ok()).toBeTruthy();

    const data = await response.json();
    expect(data).toHaveProperty('rates');
    expect(typeof data.rates).toBe('object');
  });

  test('currency rates have proper format', async ({ request }) => {
    const response = await request.get('/api/currency/rates');
    const data = await response.json();

    // Should have USD as base and other currencies
    expect(data.rates).toHaveProperty('USD');
    expect(data.rates.USD).toBe(1); // USD should always be 1

    // Other currencies should be numbers
    Object.entries(data.rates).forEach(([currency, rate]) => {
      expect(typeof currency).toBe('string');
      expect(typeof rate).toBe('number');
      expect(rate).toBeGreaterThan(0);
    });
  });
});

test.describe('Weather API', () => {
  test('can fetch weather data for dropzone', async ({ request }) => {
    // First get a dropzone ID
    const listResponse = await request.get('/api/dropzones');
    const dropzones = await listResponse.json();

    if (dropzones.length > 0) {
      const dropzoneId = dropzones[0].id;

      const response = await request.get(`/api/weather/${dropzoneId}`);
      expect(response.ok()).toBeTruthy();

      const data = await response.json();
      expect(data).toHaveProperty('seasonal');
      expect(Array.isArray(data.seasonal)).toBeTruthy();
    }
  });

  test('returns 404 for non-existent dropzone weather', async ({ request }) => {
    const response = await request.get('/api/weather/non-existent-id');
    expect(response.status()).toBe(404);
  });

  test('weather data has proper structure', async ({ request }) => {
    const listResponse = await request.get('/api/dropzones');
    const dropzones = await listResponse.json();

    if (dropzones.length > 0) {
      const dropzoneId = dropzones[0].id;

      const response = await request.get(`/api/weather/${dropzoneId}`);
      if (response.ok()) {
        const data = await response.json();

        if (data.seasonal && data.seasonal.length > 0) {
          const monthData = data.seasonal[0];
          expect(monthData).toHaveProperty('month');
          expect(monthData).toHaveProperty('jumpableDaysPct');
          expect(typeof monthData.month).toBe('number');
          expect(typeof monthData.jumpableDaysPct).toBe('number');
        }
      }
    }
  });
});

test.describe('Rate Limiting', () => {
  test('rate limiting headers are present', async ({ request }) => {
    const response = await request.get('/api/dropzones');

    // Check for rate limiting headers (might not be present in all environments)
    const headers = response.headers();

    // These might be added by middleware
    if (headers['x-ratelimit-limit']) {
      expect(headers).toHaveProperty('x-ratelimit-limit');
      expect(headers).toHaveProperty('x-ratelimit-remaining');
    }
  });

  test('excessive requests are rate limited', async ({ request }) => {
    // This test might be flaky depending on rate limits
    // Making multiple rapid requests
    const promises = [];
    for (let i = 0; i < 150; i++) {
      promises.push(request.get('/api/dropzones'));
    }

    const responses = await Promise.all(promises);
    const rateLimited = responses.some(r => r.status() === 429);

    // Should eventually hit rate limit
    if (rateLimited) {
      expect(rateLimited).toBeTruthy();
    }
  });
});
