/**
 * Task 6 Verification: Weather & Seasonality Tests
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

describe('Task 6: Weather & Seasonality', () => {
  let testDropzone: any;

  beforeEach(async () => {
    testDropzone = await prisma.dropzone.create({
      data: {
        name: `Weather Test DZ ${Date.now()}`,
        country: 'US',
        latitude: 40.0,
        longitude: -74.0,
      },
    });
  });

  afterEach(async () => {
    await prisma.weatherData.deleteMany({
      where: { dropzoneId: testDropzone.id },
    });
    await prisma.dropzone.delete({ where: { id: testDropzone.id } });
  });

  it('should store weather data by month', async () => {
    const weatherData = await prisma.weatherData.create({
      data: {
        dropzoneId: testDropzone.id,
        month: 6,
        avgTempCelsius: 25.5,
        avgWindSpeedKmh: 15.2,
        rainyDaysPct: 30.0,
        jumpableDaysPct: 85.0,
      },
    });

    expect(weatherData).toMatchObject({
      month: 6,
      avgTempCelsius: 25.5,
      avgWindSpeedKmh: 15.2,
      jumpableDaysPct: 85.0,
    });
  });

  it('should enforce unique dropzone-month combinations', async () => {
    await prisma.weatherData.create({
      data: {
        dropzoneId: testDropzone.id,
        month: 7,
        avgTempCelsius: 28.0,
      },
    });

    await expect(
      prisma.weatherData.create({
        data: {
          dropzoneId: testDropzone.id,
          month: 7,
          avgTempCelsius: 29.0,
        },
      })
    ).rejects.toThrow();
  });

  it('should calculate seasonal jumpability patterns', async () => {
    const months = [
      { month: 3, jumpable: 65.0 }, // Spring
      { month: 6, jumpable: 85.0 }, // Summer
      { month: 9, jumpable: 75.0 }, // Fall
      { month: 12, jumpable: 45.0 }, // Winter
    ];

    for (const data of months) {
      await prisma.weatherData.create({
        data: {
          dropzoneId: testDropzone.id,
          month: data.month,
          jumpableDaysPct: data.jumpable,
        },
      });
    }

    const seasonalData = await prisma.weatherData.findMany({
      where: { dropzoneId: testDropzone.id },
      orderBy: { month: 'asc' },
    });

    expect(seasonalData).toHaveLength(4);
    expect(seasonalData[1].jumpableDaysPct).toBe(85.0); // Summer peak (index 1 = month 6)
  });

  it('should handle weather API integration patterns', async () => {
    // Simulate API data structure
    const apiResponse = {
      location: { lat: 40.0, lon: -74.0 },
      monthly: [
        {
          month: 6,
          temperature: { avg: 25.5, min: 18.0, max: 33.0 },
          wind: { avg: 15.2, max: 25.0 },
          precipitation: { days: 8, percentage: 26.7 },
        },
      ],
    };

    const weatherData = await prisma.weatherData.create({
      data: {
        dropzoneId: testDropzone.id,
        month: apiResponse.monthly[0].month,
        avgTempCelsius: apiResponse.monthly[0].temperature.avg,
        avgWindSpeedKmh: apiResponse.monthly[0].wind.avg,
        rainyDaysPct: apiResponse.monthly[0].precipitation.percentage,
      },
    });

    expect(weatherData.avgTempCelsius).toBe(25.5);
    expect(weatherData.rainyDaysPct).toBe(26.7);
  });
});
