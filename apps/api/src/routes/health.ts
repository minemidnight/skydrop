import { prisma } from '@skydrop/db';
import { Hono } from 'hono';

export const healthRoutes = new Hono();

healthRoutes.get('/', async c => {
  try {
    // Check database connectivity
    await prisma.$queryRaw`SELECT 1`;
    const dbStatus = 'connected';

    const healthCheck = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: dbStatus,
    };

    return c.json(healthCheck);
  } catch (error) {
    c.status(503); // Service Unavailable
    return c.json({
      status: 'error',
      timestamp: new Date().toISOString(),
      database: 'disconnected',
      error: error instanceof Error ? error.message : 'Unknown database error',
    });
  }
});
