import { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';

import { LoadingPage } from '~/components/ui/loading';
import { env } from '~/lib/env';

export function meta() {
  return [{ title: 'Verifying... - SkyDrop' }];
}

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');
  const email = searchParams.get('email');

  useEffect(() => {
    if (!token || !email) {
      navigate('/login?error=invalid_token');
      return;
    }

    // The API endpoint handles the verification and sets the cookie.
    // We just need to redirect the user after the API call is complete.
    // The API itself will redirect on success, but we add a client-side
    // fallback redirect in case of issues.
    window.location.href = `${env.VITE_API_URL}/api/auth/verify-email?token=${token}&email=${email}`;

    // Fallback redirect after a short delay
    const timer = setTimeout(() => {
      navigate('/profile');
    }, 3000);

    return () => clearTimeout(timer);
  }, [token, email, navigate]);

  return <LoadingPage text="Verifying your magic link, please wait..." />;
}