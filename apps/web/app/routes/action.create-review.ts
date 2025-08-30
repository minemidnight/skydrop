import { json, type ActionFunctionArgs } from 'react-router-dom';
import { z } from 'zod';

import { env } from '~/lib/env';

const reviewSchema = z.object({
  dropzoneId: z.string().cuid(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().min(3).max(100).optional(),
  content: z.string().min(10).max(2000).optional(),
  isAnonymous: z.coerce.boolean().optional().default(false),
});

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const submissionData = {
    ...Object.fromEntries(formData),
    isAnonymous: formData.get('isAnonymous') === 'on',
  };

  const validationResult = reviewSchema.safeParse(submissionData);

  if (!validationResult.success) {
    return json(
      {
        error: 'Invalid submission.',
        fieldErrors: validationResult.error.format().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(`${env.VITE_API_URL}/api/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: request.headers.get('Cookie') ?? '',
      },
      body: JSON.stringify(validationResult.data),
    });

    if (!response.ok) {
      const errorData = await response.json();
      return json(
        { error: errorData.error ?? 'Failed to submit review.' },
        { status: response.status }
      );
    }

    return json({ success: true });
  } catch {
    return json(
      { error: 'A network error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
