import { Hono } from 'hono';
import { prisma } from '@skydrop/db';

const app = new Hono();

app.post('/:id/track-click', async (c) => {
  const id = c.req.param('id');

  if (!id) {
    return c.json({ error: 'Dropzone ID required' }, 400);
  }

  try {
    const updated = await prisma.dropzone.update({
      where: { id },
      data: {
        outboundClicks: {
          increment: 1,
        },
      },
      select: {
        outboundClicks: true,
      },
    });

    return c.json({
      success: true,
      clicks: updated.outboundClicks,
    });
  } catch (error) {
    return c.json({ error: 'Dropzone not found' }, 404);
  }
});

export default app;
