import { prisma } from '@skydrop/db';
import type { WeatherData } from '@skydrop/db';
import { testClient } from 'hono/testing';
import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';

vi.mock('@skydrop/db', () => ({
  prisma: {
    dropzone: {
      findUnique: vi.fn(),
    },
    weatherData: {
      findMany: vi.fn(),
    },
  },
}));

import weatherRoutes from './weather';

describe('Weather Routes', () => {
  const client = testClient(weatherRoutes) as any;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns monthly weather data and seasonal summaries for a dropzone', async () => {
    (prisma.dropzone.findUnique as Mock).mockResolvedValue({
      id: 'dz_123',
      name: 'SkyDrop California',
      country: 'US',
      region: 'California',
      city: 'Tracy',
    });

    const weatherRecords: WeatherData[] = [
      {
        id: 'weather_june',
        dropzoneId: 'dz_123',
        month: 6,
        avgTempCelsius: 25.5,
        avgWindSpeedKmh: 14.2,
        rainyDaysPct: 18,
        jumpableDaysPct: 82,
        cloudCoverPct: 35,
        data: {},
        lastUpdated: new Date('2024-06-20T00:00:00.000Z'),
        createdAt: new Date('2024-06-01T00:00:00.000Z'),
      },
      {
        id: 'weather_july',
        dropzoneId: 'dz_123',
        month: 7,
        avgTempCelsius: 28.1,
        avgWindSpeedKmh: 12.5,
        rainyDaysPct: 12,
        jumpableDaysPct: 90,
        cloudCoverPct: null,
        data: {},
        lastUpdated: new Date('2024-07-05T00:00:00.000Z'),
        createdAt: new Date('2024-07-01T00:00:00.000Z'),
      },
    ];

    (prisma.weatherData.findMany as unknown as Mock).mockResolvedValue(weatherRecords);

    const response = await client[':id'].$get({ param: { id: 'dz_123' } });
    expect(response.status).toBe(200);

    const payload = await response.json();

    expect(payload.dropzone).toMatchObject({
      id: 'dz_123',
      name: 'SkyDrop California',
    });
    expect(payload.seasonal).toHaveLength(2);
    expect(payload.seasonal[0]).toMatchObject({
      month: 6,
      season: 'summer',
      avgTempCelsius: 25.5,
      jumpableDaysPct: 82,
      lastUpdated: '2024-06-20T00:00:00.000Z',
    });

    expect(payload.seasons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          season: 'summer',
          bestMonth: 7,
          bestJumpableDaysPct: 90,
        }),
      ])
    );

    expect(payload.lastUpdated).toBe('2024-07-05T00:00:00.000Z');
  });

  it('returns 404 when the dropzone is missing', async () => {
    (prisma.dropzone.findUnique as Mock).mockResolvedValue(null);

    const response = await client[':id'].$get({ param: { id: 'missing-dz' } });

    expect(response.status).toBe(404);
  });
});
