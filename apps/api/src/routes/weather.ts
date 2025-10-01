import { createRoute, OpenAPIHono } from '@hono/zod-openapi';
import { prisma } from '@skydrop/db';
import { weatherSummaryResponseSchema } from '@skydrop/types';
import { Context } from 'hono';

import { BaseRoute, idParamSchema } from '../lib';
import { buildSeasonSummaries, normalizeMonthlyWeather } from './weather/transformers';

const WeatherResponseSchema = weatherSummaryResponseSchema;

const getWeatherRoute = createRoute({
  method: 'get',
  path: '/{id}',
  summary: 'Get weather insights for a dropzone',
  description:
    'Retrieve monthly weather observations and seasonal jumpability insights for a specific dropzone.',
  tags: ['Weather'],
  request: {
    params: idParamSchema,
  },
  responses: {
    200: {
      description: 'Weather insights for the requested dropzone.',
      content: {
        'application/json': {
          schema: WeatherResponseSchema,
        },
      },
    },
    404: {
      description: 'Dropzone weather not found.',
    },
  },
});

class WeatherRoutes extends BaseRoute<OpenAPIHono> {
  constructor() {
    super('', OpenAPIHono);
  }

  protected setupRoutes(): void {
    (this.app as any).openapi(getWeatherRoute, this.getWeather.bind(this));
  }

  private async getWeather(c: Context) {
    const validation = await this.validateParams(c, idParamSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { id } = validation.data;

    const dropzone = await prisma.dropzone.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        country: true,
        region: true,
        city: true,
      },
    });

    if (!dropzone) {
      return this.sendNotFound(c, 'Dropzone weather');
    }

    const weatherRecords = await prisma.weatherData.findMany({
      where: { dropzoneId: id },
      orderBy: { month: 'asc' },
    });

    const seasonal = normalizeMonthlyWeather(weatherRecords);
    const seasons = buildSeasonSummaries(seasonal);
    const lastUpdated = weatherRecords.length
      ? new Date(
          Math.max(
            ...weatherRecords.map(record => record.lastUpdated.getTime())
          )
        ).toISOString()
      : null;

    return c.json({
      dropzone,
      seasonal,
      seasons,
      lastUpdated,
    });
  }
}

export default new WeatherRoutes().getApp();
