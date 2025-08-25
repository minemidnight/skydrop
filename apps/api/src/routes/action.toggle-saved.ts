import type { Context } from 'hono';

export async function action(c: Context) {
  try {
    const formData = await c.req.formData();
    const dropzoneId = formData.get('dropzoneId');

    if (!dropzoneId) {
      return c.json({ error: 'dropzoneId is required' }, 400);
    }

    const response = await fetch(
      `${process.env.VITE_API_URL}/api/saved/toggle`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: c.req.header('Cookie') ?? '',
        },
        body: JSON.stringify({ dropzoneId }),
      }
    );

    // Forward the response
    if (response.ok) {
      return c.json({ success: true });
    } else {
      return c.json(
        { error: 'Failed to toggle saved status' },
        { status: response.status as any }
      );
    }
  } catch {
    return c.json({ error: 'Internal server error' }, 500);
  }
}
