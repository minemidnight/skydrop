import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/session';
import { prisma } from '@/server/db';
import { uploadDropzoneLogo } from '@/lib/blob';

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Parse the multipart form data
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const dropzoneId = formData.get('dropzoneId') as string;

    if (!file || !dropzoneId) {
      return NextResponse.json(
        { error: 'File and dropzoneId are required' },
        { status: 400 }
      );
    }

    // Verify user owns this dropzone
    const dropzoneListing = await prisma.dropzoneListing.findFirst({
      where: {
        dropzoneId,
        ownerId: user.id,
      },
    });

    if (!dropzoneListing) {
      return NextResponse.json(
        { error: 'You do not have permission to update this dropzone' },
        { status: 403 }
      );
    }

    // Check if user has a paid plan for logo uploads
    if (dropzoneListing.plan === 'BASIC') {
      return NextResponse.json(
        { error: 'Logo uploads require a Featured or Premium plan' },
        { status: 403 }
      );
    }

    // Upload the logo
    const { url } = await uploadDropzoneLogo(file, dropzoneId);

    // Update the dropzone with the new logo URL
    await prisma.dropzone.update({
      where: { id: dropzoneId },
      data: {
        logoUrl: url,
        updatedAt: new Date(),
      },
    });

    // Track the upload in analytics
    await prisma.listingAnalytics.create({
      data: {
        listingId: dropzoneListing.id,
        date: new Date(),
        views: 0,
        clicks: 0,
        inquiries: 0,
        bookings: 0,
        revenue: 0,
      },
    });

    return NextResponse.json({
      success: true,
      url,
      message: 'Logo uploaded successfully',
    });
  } catch (error) {
    console.error('Logo upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload logo' },
      { status: 500 }
    );
  }
}
