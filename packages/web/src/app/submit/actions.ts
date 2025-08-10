'use server';

import { prisma } from '@/server/db';
import { dropzoneSubmissionSchema } from '@/lib/validation';
import { redirect } from 'next/navigation';

export async function submitDropzone(formData: FormData): Promise<void> {
  // Extract all form data
  const submissionData = {
    submitterName: formData.get('submitterName')?.toString() || undefined,
    submitterEmail: formData.get('submitterEmail')?.toString() || undefined,
    message: formData.get('message')?.toString() || undefined,
    payload: {
      name: formData.get('name')?.toString(),
      country: formData.get('country')?.toString(),
      region: formData.get('region')?.toString() || undefined,
      city: formData.get('city')?.toString() || undefined,
      latitude: formData.get('latitude')
        ? parseFloat(formData.get('latitude')!.toString())
        : undefined,
      longitude: formData.get('longitude')
        ? parseFloat(formData.get('longitude')!.toString())
        : undefined,
      website: formData.get('website')?.toString() || undefined,
      phone: formData.get('phone')?.toString() || undefined,
      email: formData.get('email')?.toString() || undefined,
      currency: formData.get('currency')?.toString() || 'USD',
      priceTandem: formData.get('priceTandem')
        ? parseInt(formData.get('priceTandem')!.toString())
        : undefined,
      priceAff: formData.get('priceAff')
        ? parseInt(formData.get('priceAff')!.toString())
        : undefined,
      description: formData.get('description')?.toString() || undefined,
    },
  };

  // Validate the submission data
  const parsed = dropzoneSubmissionSchema.safeParse(submissionData);

  if (!parsed.success) {
    throw new Error(
      `Validation failed: ${parsed.error.issues.map(i => i.message).join(', ')}`
    );
  }

  try {
    // Create the submission in the database
    await prisma.dropzoneSubmission.create({
      data: {
        submitterName: parsed.data.submitterName || null,
        submitterEmail: parsed.data.submitterEmail || null,
        message: parsed.data.message || null,
        payload: parsed.data.payload,
        status: 'PENDING',
      },
    });

    // TODO: Send notification email to admins
    // await sendSubmissionNotification(parsed.data);
  } catch (error) {
    console.error('Failed to create submission:', error);
    throw new Error('Failed to submit dropzone. Please try again.');
  }

  // Redirect to success page
  redirect('/submit/success');
}
