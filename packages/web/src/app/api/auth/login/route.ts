import { z } from 'zod';
import { createMagicLinkToken } from '@/lib/auth';

const bodySchema = z.object({ email: z.string().email() });

export async function POST(req: Request) {
  const json = await req.json().catch(() => ({}));
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success)
    return Response.json({ error: 'Invalid email' }, { status: 400 });

  const { email } = parsed.data;
  const token = await createMagicLinkToken(email);

  // In a real app, send email. For now, return token for dev/testing.
  return Response.json({ ok: true, token });
}
