import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from '@skydrop/ui';
import {
  Form,
  useActionData,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router-dom';
import { z } from 'zod';

import { env } from '~/lib/env';

export function meta() {
  return [{ title: 'Login - SkyDrop' }];
}

const loginSchema = z.object({
  email: z.email('Please enter a valid email address.'),
});

interface ActionData {
  success?: boolean;
  error?: string;
  fieldErrors?: Record<string, { _errors: string[] }>;
}

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const email = formData.get('email');

  const validationResult = loginSchema.safeParse({ email });

  if (!validationResult.success) {
    return Response.json(
      { fieldErrors: (z.treeifyError(validationResult.error) as any).fieldErrors },
      { status: 400 }
    );
  }

  try {
    const apiUrl = env.VITE_API_URL;
    const response = await fetch(`${apiUrl}/api/auth/magic-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: validationResult.data.email }),
    });

    if (!response.ok) {
      const res = await response.json();
      return Response.json(
        { error: res.error ?? 'Failed to send magic link.' },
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

export default function LoginPage() {
  const actionData = useActionData() as ActionData;
  const navigation = useNavigation();
  const isSubmitting = navigation.state === 'submitting';

  if (actionData?.success) {
    return (
      <div className="max-w-md mx-auto py-12 px-4">
        <Card>
          <CardHeader>
            <CardTitle>Check Your Email</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700">
              We've sent a magic link to your email address. Click the link to
              sign in.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto py-12 px-4">
      <Card>
        <CardHeader>
          <CardTitle>Sign In / Sign Up</CardTitle>
          <CardDescription>
            Enter your email to receive a magic link to sign in.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form method="post" className="space-y-4">
            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input id="email" name="email" type="email" required />
              {actionData?.fieldErrors?.email && (
                <p className="text-red-500 text-sm mt-1">
                  {actionData.fieldErrors.email._errors[0]}
                </p>
              )}
            </div>
            {actionData?.error && (
              <p className="text-red-500 text-sm">{actionData.error}</p>
            )}
            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? 'Sending...' : 'Send Magic Link'}
            </Button>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
