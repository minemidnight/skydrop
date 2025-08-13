import { VercelBlobService } from './vercel-blob';
import type { BlobService } from './vercel-blob';

export type { BlobService };

// Environment variable to control which blob provider to use
const BLOB_PROVIDER = process.env.BLOB_PROVIDER || 'vercel';

/**
 * Factory function to get the appropriate blob service
 * This allows easy switching between providers (Vercel, S3, R2, etc.)
 */
export function getBlobService(): BlobService {
  switch (BLOB_PROVIDER) {
    case 'vercel':
      return new VercelBlobService();

    // Future providers can be added here
    // case 's3':
    //   return new S3BlobService();
    // case 'r2':
    //   return new CloudflareR2Service();

    default:
      console.warn(
        `Unknown blob provider: ${BLOB_PROVIDER}, defaulting to Vercel`
      );
      return new VercelBlobService();
  }
}

// Export convenience instance
export const blobService = getBlobService();

// Re-export helper functions
export {
  uploadDropzoneLogo,
  uploadDropzonePhoto,
  uploadUserAvatar,
  uploadReviewPhoto,
} from './vercel-blob';
