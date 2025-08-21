import { json, type ActionFunctionArgs } from 'react-router-dom';

import { env } from '~/lib/env';

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const reviewData = Object.fromEntries(formData);

  // Convert form data to the correct types for the API
  const payload = {
    ...reviewData,
    rating: parseInt(reviewData.rating as string, 10),
    isAnonymous: reviewData.isAnonymous === 'on',
  };

  const response = await fetch(`${env.VITE_API_URL}/api/reviews`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: request.headers.get('Cookie') ?? '',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const res = await response.json();
    return json(
      { error: res.error ?? 'Failed to submit review.' },
      { status: response.status }
    );
  }

  return json({ success: true });
}
