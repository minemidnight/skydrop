import { type ActionFunctionArgs } from 'react-router-dom';
import { z } from 'zod';

import { env } from '~/lib/env';

const reviewSchema = z.object({
  dropzoneId: z.cuid2(),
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
    const fieldErrors = validationResult.error.issues.reduce<Record<string, string[]>>(
      (acc, issue) => {
        const key = issue.path[0];
        if (typeof key === 'string') {
          (acc[key] ??= []).push(issue.message);
        }
        return acc;
      },
      {}
    );

    return Response.json(
      {
        error: 'Invalid submission.',
        fieldErrors,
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
      const errorData = await response
        .json()
        .catch(() => ({ error: 'Failed to submit review.' }));
      return Response.json(
        {
          error: errorData.error ?? 'Failed to submit review.',
          fieldErrors: errorData.fieldErrors,
        },
        { status: response.status }
      );
    }

    return Response.json({ success: true });
  } catch {
    return Response.json(
      { error: 'A network error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
