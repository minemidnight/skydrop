import { consumeMagicLinkToken } from '@/lib/auth';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get('token') || '';
  if (!token)
    return Response.json({ error: 'token required' }, { status: 400 });

  const user = await consumeMagicLinkToken(token);
  if (!user) return Response.json({ error: 'invalid token' }, { status: 400 });

  return Response.redirect(url.origin + '/profile');
}
