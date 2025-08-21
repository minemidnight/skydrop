import { json, type ActionFunctionArgs } from 'react-router-dom';

import { env } from '~/lib/env';

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const dropzoneId = formData.get('dropzoneId');

  if (!dropzoneId) {
    return json({ error: 'dropzoneId is required' }, { status: 400 });
  }

  const response = await fetch(`${env.VITE_API_URL}/api/saved/toggle`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: request.headers.get('Cookie') ?? '',
    },
    body: JSON.stringify({ dropzoneId }),
  });

  // The action should return the response from the API call.
  // React Router will handle the rest.
  return response;
}
