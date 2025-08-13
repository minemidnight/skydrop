import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/session';
import { prisma } from '@/server/db';
import { uploadDropzonePhoto } from '@/lib/blob';

const MAX_PHOTOS = {
  BASIC: 5,
  FEATURED: 20,
  PREMIUM: 50,
};

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const files = formData.getAll('files') as File[];
    const dropzoneId = formData.get('dropzoneId') as string;

    if (!files.length || !dropzoneId) {
      return NextResponse.json(
        { error: 'Files and dropzoneId are required' },
        { status: 400 }
      );
    }

    // Verify user owns this dropzone
    const dropzoneListing = await prisma.dropzoneListing.findFirst({
      where: {
        dropzoneId,
        ownerId: user.id,
      },
      include: {
        dropzone: true,
      },
    });

    if (!dropzoneListing) {
      return NextResponse.json(
        { error: 'You do not have permission to update this dropzone' },
        { status: 403 }
      );
    }

    // Check photo limit based on plan
    const maxPhotos = MAX_PHOTOS[dropzoneListing.plan];
    const currentPhotos = ((dropzoneListing.dropzone.photos as string[]) || [])
      .length;
    const remainingSlots = maxPhotos - currentPhotos;

    if (files.length > remainingSlots) {
      return NextResponse.json(
        {
          error: `You can only upload ${remainingSlots} more photos with your ${dropzoneListing.plan} plan`,
          maxPhotos,
          currentPhotos,
        },
        { status: 400 }
      );
    }

    // Upload all photos
    const uploadedUrls: string[] = [];
    const errors: Array<{ file: string; error: string }> = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file) continue;

      try {
        const { url } = await uploadDropzonePhoto(
          file,
          dropzoneId,
          currentPhotos + i
        );
        uploadedUrls.push(url);
      } catch (error) {
        errors.push({
          file: file.name,
          error: error instanceof Error ? error.message : 'Upload failed',
        });
      }
    }

    // Update dropzone with new photos
    if (uploadedUrls.length > 0) {
      const existingPhotos =
        (dropzoneListing.dropzone.photos as string[]) || [];
      await prisma.dropzone.update({
        where: { id: dropzoneId },
        data: {
          photos: [...existingPhotos, ...uploadedUrls],
          updatedAt: new Date(),
        },
      });
    }

    return NextResponse.json({
      success: true,
      uploadedCount: uploadedUrls.length,
      urls: uploadedUrls,
      errors: errors.length > 0 ? errors : undefined,
      message: `Successfully uploaded ${uploadedUrls.length} photos`,
    });
  } catch (error) {
    console.error('Photo upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload photos' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const dropzoneId = searchParams.get('dropzoneId');
    const photoUrl = searchParams.get('photoUrl');

    if (!dropzoneId || !photoUrl) {
      return NextResponse.json(
        { error: 'dropzoneId and photoUrl are required' },
        { status: 400 }
      );
    }

    // Verify user owns this dropzone
    const dropzoneListing = await prisma.dropzoneListing.findFirst({
      where: {
        dropzoneId,
        ownerId: user.id,
      },
      include: {
        dropzone: true,
      },
    });

    if (!dropzoneListing) {
      return NextResponse.json(
        { error: 'You do not have permission to update this dropzone' },
        { status: 403 }
      );
    }

    // Remove photo from array
    const photos = (dropzoneListing.dropzone.photos as string[]) || [];
    const updatedPhotos = photos.filter(url => url !== photoUrl);

    if (photos.length === updatedPhotos.length) {
      return NextResponse.json({ error: 'Photo not found' }, { status: 404 });
    }

    // Update dropzone
    await prisma.dropzone.update({
      where: { id: dropzoneId },
      data: {
        photos: updatedPhotos,
        updatedAt: new Date(),
      },
    });

    // TODO: Delete from blob storage
    // await blobService.delete(photoUrl);

    return NextResponse.json({
      success: true,
      message: 'Photo deleted successfully',
    });
  } catch (error) {
    console.error('Photo delete error:', error);
    return NextResponse.json(
      { error: 'Failed to delete photo' },
      { status: 500 }
    );
  }
}
