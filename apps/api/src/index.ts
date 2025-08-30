import { serve } from '@hono/node-server';
import { prometheus } from '@hono/prometheus';
import { prisma } from '@skydrop/db';
import logger from '@skydrop/shared/logger';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { nanoid } from 'nanoid';
import pinoHttp from 'pino-http';

import adminRoutes from './routes/admin';
import authRoutes from './routes/auth';
import dropzoneRoutes from './routes/dropzones';
import { healthRoutes } from './routes/health';
import profileRoutes from './routes/profile';
import reviewRoutes from './routes/reviews';
import savedRoutes from './routes/saved';
import submissionRoutes from './routes/submissions';

const app = new Hono();
const { printMetrics, registerMetrics } = prometheus();

// --- Core Middleware ---

// 1. Structured Logging with Request IDs
const httpLogger = pinoHttp({
  logger,
  genReqId: () => nanoid(),
  serializers: {
    req: req => ({
      id: req.id,
      method: req.method,
      url: req.url,
      headers: {
        ...req.headers,
        authorization: undefined,
        cookie: undefined,
      },
      remoteAddress: req.remoteAddress,
    }),
    res: res => ({
      statusCode: res.statusCode,
      headers: res.getHeaders(),
    }),
  },
  customSuccessMessage: (req, res) =>
    `[${res.statusCode}] ${req.method} ${req.url} - ${res.responseTime}ms`,
  customErrorMessage: (req, res, err) =>
    `[${res.statusCode}] ${req.method} ${req.url} - ${err.message}`,
});
app.use('*', c => httpLogger(c.req.raw, c.res));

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

// --- System Routes ---
app.get('/metrics', printMetrics);
app.get('/', c => c.json({ message: 'SkyDrop API Server', version: '1.0.0' }));

// --- Global Error Handler ---
app.onError((err, c) => c.json({ error: 'Internal Server Error' }, 500));

// --- Server Initialization and Shutdown ---
const port = parseInt(process.env.PORT ?? '47201', 10);

const server = serve({ fetch: app.fetch, port }, info => {
  logger.info(
    { port: info.port, env: process.env.NODE_ENV ?? 'development' },
    `Server listening on http://localhost:${info.port}`
  );
});

const GRACEFUL_SHUTDOWN_TIMEOUT = 30000; // 30 seconds, matching Kubernetes default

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
