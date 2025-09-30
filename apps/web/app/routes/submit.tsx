import {
  useToastStore,
  Button,
  Card,
  Input,
  Label,
  Textarea,
} from '@skydrop/ui';
import { Send, CheckCircle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import {
  Form,
  useActionData,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router-dom';
import { z } from 'zod';

import { env } from '~/lib/env';

export function meta() {
  return [
    { title: 'Submit a Dropzone - SkyDrop' },
    {
      name: 'description',
      content: 'Add or update a dropzone in the SkyDrop directory.',
    },
  ];
}

// Zod schema for robust client-side and server-side validation
const submissionSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters.'),
  country: z.string().min(2, 'Country is required.'),
  city: z.string().optional(),
  description: z.string().optional(),
  website: z.url('Must be a valid URL.').optional().or(z.literal('')),
  submitterEmail: z.email('A valid email is required.'),
  submitterName: z.string().min(2, 'Name must be at least 2 characters.').optional(),
  message: z
    .string()
    .max(2000, 'Message must be 2000 characters or fewer.')
    .optional(),
});

interface ActionData {
  success?: boolean;
  error?: string;
  fieldErrors?: Record<string, { _errors: string[] }>;
}

export async function action({
  request,
}: ActionFunctionArgs): Promise<Response> {
  const formData = await request.formData();
  const submissionData = Object.fromEntries(formData);

  const validationResult = submissionSchema.safeParse(submissionData);

  if (!validationResult.success) {
    return Response.json(
      {
        error: 'Invalid submission. Please check the fields.',
        fieldErrors: (z.treeifyError(validationResult.error) as any).fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const apiUrl = env.VITE_API_URL;
    const data = validationResult.data;
    const toOptional = (value?: string) => {
      if (!value) return undefined;
      const trimmed = value.trim();
      return trimmed.length > 0 ? trimmed : undefined;
    };

    const payload = {
      name: data.name.trim(),
      country: data.country.trim(),
      city: toOptional(data.city),
      description: toOptional(data.description),
      website: toOptional(data.website),
    };

    const requestBody = {
      payload,
      submitter: {
        email: data.submitterEmail.toLowerCase(),
        name: toOptional(data.submitterName),
        message: toOptional(data.message),
      },
    };
    const response = await fetch(`${apiUrl}/api/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const res = await response.json();
      return Response.json(
        {
          error:
            res.error ?? 'Submission failed on the server. Please try again.',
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

export default function Submit() {
  const actionData = useActionData() as ActionData;
  const navigation = useNavigation();
  const isSubmitting = navigation.state === 'submitting';
  const toast = useToastStore(state => state.toast);
  const formRef = useRef<HTMLFormElement>(null);
  const hasSubmitted = useRef(false);

  useEffect(() => {
    if (navigation.state === 'idle' && actionData && hasSubmitted.current) {
      if (actionData.success) {
        toast({
          title: 'Submission Received!',
          description:
            'Thank you. Our team will review the information and add it to the directory shortly.',
        });
        formRef.current?.reset();
      } else if (actionData.error && !actionData.fieldErrors) {
        toast({
          variant: 'destructive',
          title: 'Submission Failed',
          description: actionData.error,
        });
      }
      hasSubmitted.current = false; // Reset after handling
    }
  }, [actionData, navigation.state, toast]);

  if (actionData?.success && navigation.state === 'idle') {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
        <Card className="p-8">
          <CheckCircle className="h-16 w-16 mx-auto text-green-500 mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Submission Received!
          </h2>
          <p className="text-gray-600">
            Thank you. Our team will review the information and add it to the
            directory shortly.
          </p>
        </Card>
      </main>
    );
  }

  return (
    <div className="bg-gray-50 py-12">
      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">
          Submit a Dropzone
        </h2>
        <p className="text-gray-600 mb-8">
          Help us keep our directory up-to-date. Fill out the form below to add
          or update a dropzone.
        </p>
        <Card className="p-8">
          <Form
            ref={formRef}
            method="post"
            className="space-y-6"
            onSubmit={() => (hasSubmitted.current = true)}
          >
            <div>
              <Label htmlFor="name">Dropzone Name *</Label>
              <Input id="name" name="name" type="text" required />
              {actionData?.fieldErrors?.name && (
                <p className="text-red-500 text-sm mt-1">
                  {actionData.fieldErrors.name._errors[0]}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="country">Country *</Label>
                <Input id="country" name="country" type="text" required />
                {actionData?.fieldErrors?.country && (
                  <p className="text-red-500 text-sm mt-1">
                    {actionData.fieldErrors.country._errors[0]}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="city">City</Label>
                <Input id="city" name="city" type="text" />
              </div>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" name="description" rows={4} />
            </div>

            <div>
              <Label htmlFor="website">Website</Label>
              <Input
                id="website"
                name="website"
                type="url"
                placeholder="https://example.com"
              />
              {actionData?.fieldErrors?.website && (
                <p className="text-red-500 text-sm mt-1">
                  {actionData.fieldErrors.website._errors[0]}
                </p>
              )}
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Your Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="submitterName">Your Name</Label>
                  <Input id="submitterName" name="submitterName" type="text" />
                  {actionData?.fieldErrors?.submitterName && (
                    <p className="text-red-500 text-sm mt-1">
                      {actionData.fieldErrors.submitterName._errors[0]}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="submitterEmail">Your Email *</Label>
                  <Input
                    id="submitterEmail"
                    name="submitterEmail"
                    type="email"
                    required
                  />
                  {actionData?.fieldErrors?.submitterEmail && (
                    <p className="text-red-500 text-sm mt-1">
                      {actionData.fieldErrors.submitterEmail._errors[0]}
                    </p>
                  )}
                </div>
              </div>
              <div>
                <Label htmlFor="message">Additional Notes</Label>
                <Textarea id="message" name="message" rows={3} />
                {actionData?.fieldErrors?.message && (
                  <p className="text-red-500 text-sm mt-1">
                    {actionData.fieldErrors.message._errors[0]}
                  </p>
                )}
              </div>
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              <Send className="h-4 w-4 mr-2" />
              {isSubmitting ? 'Submitting...' : 'Submit Dropzone'}
            </Button>
          </Form>
        </Card>
      </main>
    </div>
  );
}
