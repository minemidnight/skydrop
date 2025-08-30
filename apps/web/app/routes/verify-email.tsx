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
      // If the token or email is missing, redirect to login with an error.
      navigate('/login?error=invalid_link');
      return;
    }

    // The API endpoint handles the verification, sets the session cookie,
    // and performs a server-side redirect to the application's base URL.
    // This client-side redirect is a fallback mechanism.
    const verificationUrl = `${
      env.VITE_API_URL
    }/api/auth/verify-email?token=${token}&email=${encodeURIComponent(email)}`;

    window.location.href = verificationUrl;

    // In case the server-side redirect fails, navigate to the profile page
    // after a delay, assuming the cookie was set.
    const timer = setTimeout(() => {
      navigate('/profile');
    }, 5000); // Increased delay to ensure API has time to respond

    return () => clearTimeout(timer);
  }, [token, email, navigate]);

  return <LoadingPage text="Verifying your magic link, please wait..." />;
}
