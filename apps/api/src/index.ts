import { serve } from '@hono/node-server';
import { prometheus } from '@hono/prometheus';
import { swaggerUI } from '@hono/swagger-ui';
import { OpenAPIHono } from '@hono/zod-openapi';
import { prisma } from '@skydrop/db';
import { logger } from '@skydrop/shared';
import { cors } from 'hono/cors';
import { nanoid } from 'nanoid';

import adminRoutes from './routes/admin';
import authRoutes from './routes/auth';
import dropzoneRoutes from './routes/dropzones';
import { healthRoutes } from './routes/health';
import profileRoutes from './routes/profile';
import reviewRoutes from './routes/reviews';
import savedRoutes from './routes/saved';
import submissionRoutes from './routes/submissions';
import weatherRoutes from './routes/weather';
import sitemapRoutes from './routes/sitemap';

// Use OpenAPIHono for automatic spec generation
const app = new OpenAPIHono();
const { printMetrics, registerMetrics } = prometheus();

// --- Core Middleware ---

// 1. Structured Logging with Request IDs
app.use('*', async (c, next) => {
  const start = Date.now();
  const requestId = nanoid();
  // Store requestId in header for access in handlers
  c.header('X-Request-ID', requestId);

  logger.info(
    {
      requestId,
      method: c.req.method,
      url: c.req.url,
      userAgent: c.req.header('User-Agent'),
      ip:
        c.req.header('CF-Connecting-IP') ??
        c.req.header('X-Forwarded-For') ??
        'unknown',
    },
    'Request started'
  );

  await next();

  const duration = Date.now() - start;
  logger.info(
    {
      requestId,
      method: c.req.method,
      url: c.req.url,
      status: c.res.status,
      duration: `${duration}ms`,
    },
    'Request completed'
  );
});

// 2. Prometheus Metrics
app.use('*', registerMetrics);

// 3. CORS Configuration
const allowedOrigins = (
  process.env.CORS_ORIGINS ??
  'http://localhost:47200,https://app.local.skydrop.zone:47281'
).split(',');
app.use(
  '*',
  cors({
    origin: allowedOrigins,
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// --- API Routes ---
app.route('/api/health', healthRoutes);
app.route('/api/dropzones', dropzoneRoutes);
app.route('/api/auth', authRoutes);
app.route('/api/admin', adminRoutes);
app.route('/api/profile', profileRoutes);
app.route('/api/saved', savedRoutes);
app.route('/api/reviews', reviewRoutes);
app.route('/api/submissions', submissionRoutes);
app.route('/api/weather', weatherRoutes);

// --- System and Documentation Routes ---
app.get('/metrics', printMetrics);
app.get('/', c => c.json({ message: 'SkyDrop API Server', version: '1.0.0' }));
app.route('/', sitemapRoutes); // Sitemap at /sitemap.xml

// OpenAPI Specification
app.doc('/api/openapi.json', {
  openapi: '3.0.0',
  info: {
    version: '1.0.0',
    title: 'SkyDrop API',
    description: 'Official API for the SkyDrop platform.',
  },
});

// Swagger UI
app.get('/api/docs', swaggerUI({ url: '/api/openapi.json' }));

// --- Global Error Handler ---
app.onError((err, c) => {
  logger.error(
    { err, path: c.req.path, method: c.req.method },
    'Unhandled API Error'
  );
  return c.json({ error: 'Internal Server Error' }, 500);
});

// --- Server Initialization and Shutdown ---
const port = parseInt(process.env.PORT ?? '47201', 10);

const server = serve({ fetch: app.fetch, port }, info => {
  logger.info(
    { port: info.port, env: process.env.NODE_ENV ?? 'development' },
    `Server listening on http://localhost:${info.port}`
  );
  logger.info(`API Docs available at http://localhost:${info.port}/api/docs`);
});

const GRACEFUL_SHUTDOWN_TIMEOUT = 30000;

const gracefulShutdown = (signal: string) => {
  logger.warn(`Received ${signal}, starting graceful shutdown...`);

  server.close(async err => {
    if (err) {
      logger.error({ err }, 'Error during server shutdown');
      process.exit(1);
    }
    logger.info('HTTP server closed.');

    try {
      await prisma.$disconnect();
      logger.info('Database connections closed successfully.');
    } catch (dbErr) {
      logger.error({ err: dbErr }, 'Error closing database connections.');
    }

    logger.info('Graceful shutdown complete.');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Graceful shutdown timed out. Forcing exit.');
    process.exit(1);
  }, GRACEFUL_SHUTDOWN_TIMEOUT);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export default app;
