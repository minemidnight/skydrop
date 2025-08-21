import { serve } from '@hono/node-server';
import { prometheus } from '@hono/prometheus';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger as pinoHttp } from 'pino-http';

import logger from './lib/logger';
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

// Metrics Middleware
app.use('*', registerMetrics);

// Structured Logging Middleware using pino-http
app.use(
  '*',
  pinoHttp({
    logger,
    // Define custom serializers for Hono's request and response objects
    serializers: {
      req: req => ({
        method: req.method,
        url: req.url,
        headers: req.headers,
        remoteAddress: req.remoteAddress,
      }),
      res: res => ({
        statusCode: res.statusCode,
        headers: res.headers,
      }),
    },
  })
);

// Environment-driven CORS Configuration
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

// API Routes
app.route('/api/health', healthRoutes);
app.route('/api/dropzones', dropzoneRoutes);
app.route('/api/auth', authRoutes);
app.route('/api/admin', adminRoutes);
app.route('/api/profile', profileRoutes);
app.route('/api/saved', savedRoutes);
app.route('/api/reviews', reviewRoutes);
app.route('/api/submissions', submissionRoutes);

// Metrics Endpoint
app.get('/metrics', printMetrics);

app.get('/', c => {
  return c.json({
    message: 'SkyDrop API Server',
    version: '1.0.0',
  });
});

// Global Error Handler
app.onError((err, c) => {
  logger.error({ err, req: c.req, res: c.res }, 'Unhandled API Error');
  return c.json({ error: 'Internal Server Error' }, 500);
});

const port = parseInt(process.env.PORT ?? '47201', 10);
logger.info(
  { port, env: process.env.NODE_ENV ?? 'development' },
  'Server starting'
);

serve({
  fetch: app.fetch,
  port,
});

export default app;
