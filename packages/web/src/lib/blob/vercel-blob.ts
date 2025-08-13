import { put, del, list } from '@vercel/blob';
import type { PutBlobResult, ListBlobResult } from '@vercel/blob';
import {
  imageProcessor,
  type ImageFormat,
  type ImageSize,
} from '../image-optimization';

export interface BlobService {
  upload(file: File | Buffer, path: string): Promise<string>;
  delete(url: string): Promise<void>;
  list(options?: { prefix?: string; limit?: number }): Promise<ListBlobResult>;
  getUrl(path: string): string;
}

export interface UploadOptions {
  maxSizeInBytes?: number;
  allowedTypes?: string[];
  generateOptimized?: boolean;
}

const DEFAULT_UPLOAD_OPTIONS: UploadOptions = {
  maxSizeInBytes: 10 * 1024 * 1024, // 10MB
  allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  generateOptimized: true,
};

export class VercelBlobService implements BlobService {
  private token: string;

  constructor(token?: string) {
    this.token = token || process.env.BLOB_READ_WRITE_TOKEN || '';
    if (!this.token) {
      console.warn(
        '[VercelBlob] No token provided, blob storage will not work'
      );
    }
  }

  /**
   * Upload a file to Vercel Blob storage
   */
  async upload(
    file: File | Buffer,
    path: string,
    options: UploadOptions = DEFAULT_UPLOAD_OPTIONS
  ): Promise<string> {
    try {
      // Validate file size
      const size = file instanceof File ? file.size : file.byteLength;
      if (options.maxSizeInBytes && size > options.maxSizeInBytes) {
        throw new Error(
          `File size exceeds maximum allowed size of ${options.maxSizeInBytes} bytes`
        );
      }

      // Validate file type for File objects
      if (file instanceof File && options.allowedTypes) {
        if (!options.allowedTypes.includes(file.type)) {
          throw new Error(`File type ${file.type} is not allowed`);
        }
      }

      // Upload to Vercel Blob
      const blob = await put(path, file, {
        access: 'public',
        token: this.token,
      });

      // Generate optimized versions if requested
      if (options.generateOptimized && file instanceof File) {
        await this.generateOptimizedVersions(blob.url, path);
      }

      return blob.url;
    } catch (error) {
      console.error('[VercelBlob] Upload failed:', error);
      throw error;
    }
  }

  /**
   * Delete a file from Vercel Blob storage
   */
  async delete(url: string): Promise<void> {
    try {
      await del(url, { token: this.token });
    } catch (error) {
      console.error('[VercelBlob] Delete failed:', error);
      throw error;
    }
  }

  /**
   * List files in Vercel Blob storage
   */
  async list(options?: {
    prefix?: string;
    limit?: number;
  }): Promise<ListBlobResult> {
    try {
      return await list({
        ...options,
        token: this.token,
      });
    } catch (error) {
      console.error('[VercelBlob] List failed:', error);
      throw error;
    }
  }

  /**
   * Get URL for a file path
   */
  getUrl(path: string): string {
    // In production, this would be the actual blob URL
    return `https://${process.env.VERCEL_BLOB_STORE_ID}.public.blob.vercel-storage.com/${path}`;
  }

  /**
   * Generate optimized versions of an image
   */
  private async generateOptimizedVersions(
    originalUrl: string,
    basePath: string
  ): Promise<Record<string, string>> {
    try {
      // Download the original image
      const response = await fetch(originalUrl);
      const buffer = Buffer.from(await response.arrayBuffer());

      // Generate optimized versions using the image processor
      const optimizedUrls: Record<string, string> = {};

      // Define sizes to generate
      const sizes: ImageSize[] = ['thumbnail', 'small', 'medium', 'large'];
      const formats: ImageFormat[] = ['webp', 'avif'];

      for (const format of formats) {
        for (const size of sizes) {
          const optimizedPath = `${basePath}-${size}.${format}`;
          // In a real implementation, we'd process the image and upload
          // For now, we'll just return placeholder URLs
          optimizedUrls[`${size}-${format}`] = this.getUrl(optimizedPath);
        }
      }

      return optimizedUrls;
    } catch (error) {
      console.error(
        '[VercelBlob] Failed to generate optimized versions:',
        error
      );
      return {};
    }
  }
}

// Helper functions for specific upload types

export async function uploadDropzoneLogo(
  file: File,
  dropzoneId: string
): Promise<{ url: string; optimizedUrls?: Record<string, string> }> {
  const blobService = new VercelBlobService();
  const path = `dropzones/${dropzoneId}/logo-${Date.now()}.${file.name.split('.').pop()}`;

  const url = await blobService.upload(file, path, {
    maxSizeInBytes: 5 * 1024 * 1024, // 5MB for logos
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
    generateOptimized: true,
  });

  return { url };
}

export async function uploadDropzonePhoto(
  file: File,
  dropzoneId: string,
  photoIndex: number
): Promise<{ url: string }> {
  const blobService = new VercelBlobService();
  const path = `dropzones/${dropzoneId}/photo-${photoIndex}-${Date.now()}.${file.name.split('.').pop()}`;

  const url = await blobService.upload(file, path, {
    maxSizeInBytes: 10 * 1024 * 1024, // 10MB for photos
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
    generateOptimized: true,
  });

  return { url };
}

export async function uploadUserAvatar(
  file: File,
  userId: string
): Promise<{ url: string }> {
  const blobService = new VercelBlobService();
  const path = `users/${userId}/avatar-${Date.now()}.${file.name.split('.').pop()}`;

  const url = await blobService.upload(file, path, {
    maxSizeInBytes: 2 * 1024 * 1024, // 2MB for avatars
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
    generateOptimized: true,
  });

  return { url };
}

export async function uploadReviewPhoto(
  file: File,
  reviewId: string,
  photoIndex: number
): Promise<{ url: string }> {
  const blobService = new VercelBlobService();
  const path = `reviews/${reviewId}/photo-${photoIndex}-${Date.now()}.${file.name.split('.').pop()}`;

  const url = await blobService.upload(file, path, {
    maxSizeInBytes: 5 * 1024 * 1024, // 5MB for review photos
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
    generateOptimized: true,
  });

  return { url };
}

// Export singleton instance
export const vercelBlobService = new VercelBlobService();
