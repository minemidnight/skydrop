import { redirect, type ActionFunction } from 'react-router-dom';

import { env } from '~/lib/env';

export const action: ActionFunction = async () => {
  // This action is called via a POST request from a Form.
  // It calls our backend logout endpoint, which will invalidate the session cookie.
  await fetch(`${env.VITE_API_URL}/api/auth/logout`, { method: 'POST' });

  // Redirect the user to the homepage after logging out.
  return redirect('/');
};
