import { prisma } from '@skydrop/db';
import { Context } from 'hono';
import { z } from 'zod';

import { BaseRoute, createWithLogging, deleteWithLogging } from '../lib';
import { authMiddleware } from '../middleware/auth';

// Shared saved validation schemas
const toggleSavedSchema = z.object({
  dropzoneId: z.string().min(1, 'Dropzone ID is required'),
});

class SavedRoutes extends BaseRoute {
  protected setupRoutes(): void {
    // GET /api/saved - Get the current user's saved dropzones
    this.addRoute('get', '/', this.getSavedDropzones.bind(this));

    // POST /api/saved/toggle - Add or remove a dropzone from saved list
    this.addRoute('post', '/toggle', this.toggleSavedDropzone.bind(this));
  }

  private async getSavedDropzones(c: Context) {
    // Get authenticated user
    const user = c.get('user');
    if (!user) {
      return this.sendError(c, 'Unauthorized', 401);
    }

    try {
      const savedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: user.id },
        include: {
          dropzone: true, // Include the full dropzone details
        },
        orderBy: { createdAt: 'desc' },
      });

      return this.sendSuccess(
        c,
        savedDropzones.map((s: { dropzone: any }) => s.dropzone)
      );
    } catch (error) {
      console.error('Failed to get saved dropzones:', {
        error,
        userId: user.id,
      });
      return this.sendError(c, 'Failed to retrieve saved dropzones.');
    }
  }

  private async toggleSavedDropzone(c: Context) {
    // Get authenticated user
    const user = c.get('user');
    if (!user) {
      return this.sendError(c, 'Unauthorized', 401);
    }

    // Validate request body
    const bodyValidation = await this.validateBody(c, toggleSavedSchema);
    if (!bodyValidation.success) {
      return (bodyValidation as { success: false; response: Response })
        .response;
    }

    const { dropzoneId } = (
      bodyValidation as { success: true; data: { dropzoneId: string } }
    ).data;

    try {
      const existing = await prisma.savedDropzone.findUnique({
        where: {
          userId_dropzoneId: {
            userId: user.id,
            dropzoneId,
          },
        },
      });

      if (existing) {
        // It exists, so we remove it
        await deleteWithLogging(
          prisma.savedDropzone,
          { id: existing.id },
          `Saved dropzone removed: user ${user.id}, dropzone ${dropzoneId}`
        );
        return this.sendSuccess(c, { saved: false });
      } else {
        // It doesn't exist, so we add it
        await createWithLogging(
          prisma.savedDropzone,
          {
            userId: user.id,
            dropzoneId,
          },
          undefined,
          `Saved dropzone added: user ${user.id}, dropzone ${dropzoneId}`
        );
        return this.sendSuccess(c, { saved: true });
      }
    } catch (error) {
      console.error('Failed to toggle saved dropzone:', {
        error,
        userId: user.id,
        dropzoneId,
      });
      return this.sendError(c, 'Failed to update saved dropzone status.');
    }
  }
}

// Create the routes with authentication middleware
const savedRoutes = new SavedRoutes().getApp();

// Protect all routes in this file
savedRoutes.use('*', authMiddleware);

export default savedRoutes;
