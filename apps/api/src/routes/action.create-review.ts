import type { Context } from 'hono';

export async function action(c: Context) {
  try {
    const formData = await c.req.formData();
    const reviewData = Object.fromEntries(formData);

    // Convert form data to the correct types for the API
    const payload = {
      ...reviewData,
      rating: parseInt(reviewData.rating as string, 10),
      isAnonymous: reviewData.isAnonymous === 'on',
    };

    // Forward to the reviews endpoint
    const response = await fetch(`${process.env.VITE_API_URL}/api/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: c.req.header('Cookie') ?? '',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const res = await response.json().catch(() => ({}));
      return c.json(
        { error: res.error ?? 'Failed to submit review.' },
        { status: response.status as any }
      );
    }

    return c.json({ success: true });
  } catch {
    return c.json({ error: 'Internal server error' }, 500);
  }
}
