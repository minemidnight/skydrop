import { type ActionFunctionArgs } from 'react-router-dom';

import { env } from '~/lib/env';

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const dropzoneId = formData.get('dropzoneId');

  if (!dropzoneId || typeof dropzoneId !== 'string') {
    return Response.json({ error: 'Dropzone ID is required.' }, { status: 400 });
  }

  try {
    const response = await fetch(`${env.VITE_API_URL}/api/saved/toggle`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Forward the user's session cookie to the API
        Cookie: request.headers.get('Cookie') ?? '',
      },
      body: JSON.stringify({ dropzoneId }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      return Response.json(
        { error: errorData.error ?? 'Failed to toggle saved status.' },
        { status: response.status }
      );
    }

    const data = await response.json();
    return Response.json({ saved: data.saved });
  } catch {
    return Response.json(
      { error: 'A network error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
