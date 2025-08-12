'use server';

import { prisma } from '@/server/db';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

async function authOk(): Promise<boolean> {
  const h = await headers();
  const auth = (h.get('authorization') || '').toString();
  const expected = process.env.ADMIN_PASSWORD || '';
  if (!auth.startsWith('Basic ')) return false;
  const creds = Buffer.from(auth.slice(6), 'base64').toString('utf8');
  const [, password] = creds.split(':');
  return password === expected && expected.length > 0;
}

export async function createDropzone(formData: FormData): Promise<void> {
  if (!(await authOk())) throw new Error('Unauthorized');
  const name = String(formData.get('name') || '');
  const country = String(formData.get('country') || '');
  const region = (formData.get('region') as string) || null;
  const city = (formData.get('city') as string) || null;
  const latitude = Number(formData.get('latitude'));
  const longitude = Number(formData.get('longitude'));
  const currency = (formData.get('currency') as string) || 'USD';
  const priceTandem = formData.get('priceTandem')
    ? Number(formData.get('priceTandem'))
    : null;
  const priceAff = formData.get('priceAff')
    ? Number(formData.get('priceAff'))
    : null;

  await prisma.dropzone.create({
    data: {
      name,
      country,
      region,
      city,
      latitude,
      longitude,
      currency,
      priceTandem,
      priceAff,
    },
  });
}

export async function updateDropzone(
  id: string,
  formData: FormData
): Promise<void> {
  if (!(await authOk())) throw new Error('Unauthorized');
  const region = (formData.get('region') as string) || null;
  const city = (formData.get('city') as string) || null;
  const currency = (formData.get('currency') as string) || 'USD';
  const priceTandem = formData.get('priceTandem')
    ? Number(formData.get('priceTandem'))
    : null;
  const priceAff = formData.get('priceAff')
    ? Number(formData.get('priceAff'))
    : null;

  await prisma.dropzone.update({
    where: { id },
    data: { region, city, currency, priceTandem, priceAff },
  });
}

export async function getSubmissions() {
  if (!(await authOk())) throw new Error('Unauthorized');

  return await prisma.dropzoneSubmission.findMany({
    where: { status: 'PENDING' },
    include: {
      dropzone: {
        select: { id: true, name: true, country: true, city: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function approveSubmission(submissionId: string) {
  if (!(await authOk())) throw new Error('Unauthorized');

  const submission = await prisma.dropzoneSubmission.findUnique({
    where: { id: submissionId },
    include: { dropzone: true },
  });

  if (!submission) throw new Error('Submission not found');

  // Apply the submission payload to the dropzone
  if (submission.dropzoneId) {
    // Update existing dropzone
    await prisma.dropzone.update({
      where: { id: submission.dropzoneId },
      data: submission.payload as unknown as Parameters<
        typeof prisma.dropzone.update
      >[0]['data'],
    });
  } else {
    // Create new dropzone
    await prisma.dropzone.create({
      data: submission.payload as unknown as Parameters<
        typeof prisma.dropzone.create
      >[0]['data'],
    });
  }

  // Mark submission as approved
  await prisma.dropzoneSubmission.update({
    where: { id: submissionId },
    data: {
      status: 'APPROVED',
      decidedAt: new Date(),
    },
  });

  redirect('/admin');
}

export async function rejectSubmission(
  submissionId: string,
  formData: FormData
) {
  if (!(await authOk())) throw new Error('Unauthorized');

  const decisionNote = formData.get('decisionNote')?.toString();

  await prisma.dropzoneSubmission.update({
    where: { id: submissionId },
    data: {
      status: 'REJECTED',
      decidedAt: new Date(),
      decisionNote: decisionNote || null,
    },
  });

  redirect('/admin');
}

export async function getPendingReviews() {
  if (!(await authOk())) throw new Error('Unauthorized');

  return await prisma.review.findMany({
    where: { isApproved: false },
    include: {
      user: {
        select: { email: true },
      },
      dropzone: {
        select: { name: true, country: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function approveReview(reviewId: string) {
  if (!(await authOk())) throw new Error('Unauthorized');

  await prisma.review.update({
    where: { id: reviewId },
    data: { isApproved: true },
  });

  redirect('/admin');
}

export async function deleteReview(reviewId: string) {
  if (!(await authOk())) throw new Error('Unauthorized');

  await prisma.review.delete({
    where: { id: reviewId },
  });

  redirect('/admin');
}

export async function getApiKeys() {
  if (!(await authOk())) throw new Error('Unauthorized');

  return await prisma.apiKey.findMany({
    select: {
      id: true,
      name: true,
      provider: true,
      isActive: true,
      dailyLimit: true,
      usageCount: true,
      lastUsed: true,
      createdAt: true,
    },
    orderBy: { name: 'asc' },
  });
}

export async function createApiKey(formData: FormData) {
  if (!(await authOk())) throw new Error('Unauthorized');

  const name = formData.get('name')?.toString();
  const keyValue = formData.get('keyValue')?.toString();
  const provider = formData.get('provider')?.toString();
  const dailyLimit = formData.get('dailyLimit')
    ? parseInt(formData.get('dailyLimit')?.toString() || '0')
    : undefined;

  if (!name || !keyValue || !provider) {
    throw new Error('Missing required fields');
  }

  const { setApiKey } = await import('@/lib/currency');
  await setApiKey(name, keyValue, provider, dailyLimit);

  redirect('/admin');
}

export async function toggleApiKey(keyId: string, isActive: boolean) {
  if (!(await authOk())) throw new Error('Unauthorized');

  await prisma.apiKey.update({
    where: { id: keyId },
    data: { isActive },
  });

  redirect('/admin');
}
