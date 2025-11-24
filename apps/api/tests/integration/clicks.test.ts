import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Hono } from 'hono';
import { prisma } from '@skydrop/db';
import clickRoutes from '../src/routes/dropzones/clicks';

describe('Click Tracking API', () => {
  let app: Hono;
  let testDropzoneId: string;

  beforeAll(async () => {
    // Create test dropzone
    const dropzone = await prisma.dropzone.create({
      data: {
        id: 'test_click_tracking',
        name: 'Test Dropzone',
        country: 'US',
        latitude: 34.0522,
        longitude: -118.2437,
        currency: 'USD',
      },
    });
    testDropzoneId = dropzone.id;

    // Setup app
    app = new Hono();
    app.route('/', clickRoutes);
  });

  afterAll(async () => {
    await prisma.dropzone.delete({
      where: { id: testDropzoneId },
    });
  });

  it('should increment outbound clicks', async () => {
    const res = await app.request(`/${testDropzoneId}/track-click`, {
      method: 'POST',
    });

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.clicks).toBe(1);

    // Verify in database
    const dropzone = await prisma.dropzone.findUnique({
      where: { id: testDropzoneId },
    });
    expect(dropzone?.outboundClicks).toBe(1);
  });

  it('should increment multiple times', async () => {
    // Click 1
    await app.request(`/${testDropzoneId}/track-click`, { method: 'POST' });
    
    // Click 2
    const res = await app.request(`/${testDropzoneId}/track-click`, { method: 'POST' });
    
    const data = await res.json();
    expect(data.clicks).toBeGreaterThanOrEqual(2);
  });

  it('should return 404 for non-existent dropzone', async () => {
    const res = await app.request('/non_existent_id/track-click', {
      method: 'POST',
    });

    expect(res.status).toBe(404);
  });
});
