/**
 * Image optimization utilities
 * Handles image processing, WebP conversion, responsive images, and CDN integration
 */

// Conditional import for Sharp to avoid build errors when not installed
let sharp: unknown = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  sharp = require('sharp');
} catch {
  console.log(
    '[ImageOptimizer] Sharp not available, image optimization disabled'
  );
}

import path from 'path';
import fs from 'fs/promises';
import { generateCacheKey, setCache, getCache, CACHE_TTL } from './cache';

// Image optimization configuration
export const IMAGE_CONFIG = {
  formats: ['avif', 'webp', 'jpeg'] as const,
  sizes: {
    thumbnail: { width: 150, height: 150 },
    small: { width: 300, height: 200 },
    medium: { width: 600, height: 400 },
    large: { width: 1200, height: 800 },
    hero: { width: 1920, height: 1080 },
  },
  quality: {
    avif: 80,
    webp: 85,
    jpeg: 90,
  },
} as const;

export type ImageFormat = (typeof IMAGE_CONFIG.formats)[number];
export type ImageSize = keyof typeof IMAGE_CONFIG.sizes;

/**
 * Image processing utilities using Sharp
 */
export class ImageProcessor {
  private static instance: ImageProcessor;
  private outputDir: string;

  private constructor() {
    this.outputDir = path.join(process.cwd(), 'public', 'optimized');
    this.ensureOutputDirectory();
  }

  public static getInstance(): ImageProcessor {
    if (!ImageProcessor.instance) {
      ImageProcessor.instance = new ImageProcessor();
    }
    return ImageProcessor.instance;
  }

  private async ensureOutputDirectory(): Promise<void> {
    try {
      await fs.mkdir(this.outputDir, { recursive: true });
    } catch (error) {
      console.error(
        '[ImageOptimizer] Failed to create output directory:',
        error
      );
    }
  }

  /**
   * Optimize a single image with multiple formats and sizes
   */
  async optimizeImage(
    inputPath: string,
    filename: string,
    options: {
      sizes?: ImageSize[];
      formats?: ImageFormat[];
      quality?: Partial<typeof IMAGE_CONFIG.quality>;
    } = {}
  ): Promise<{
    original: string;
    optimized: Record<ImageFormat, Record<ImageSize, string>>;
    metadata: Record<string, unknown>;
  }> {
    if (!sharp) {
      throw new Error('Sharp is not available - image optimization disabled');
    }
    const {
      sizes = Object.keys(IMAGE_CONFIG.sizes) as ImageSize[],
      formats = IMAGE_CONFIG.formats,
      quality = IMAGE_CONFIG.quality,
    } = options;

    try {
      // Get image metadata
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const image = (sharp as any)(inputPath);
      const metadata = await image.metadata();

      const optimized: Record<string, Record<string, string>> = {};
      const name = path.parse(filename).name;

      // Process each format and size combination
      for (const format of formats) {
        optimized[format] = {};

        for (const sizeName of sizes) {
          const size = IMAGE_CONFIG.sizes[sizeName];
          const outputFilename = `${name}-${sizeName}.${format}`;
          const outputPath = path.join(this.outputDir, outputFilename);

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          let pipeline = (sharp as any)(inputPath).resize(
            size.width,
            size.height,
            {
              fit: 'cover',
              position: 'center',
            }
          );

          // Apply format-specific optimization
          switch (format) {
            case 'avif':
              pipeline = pipeline.avif({ quality: quality.avif });
              break;
            case 'webp':
              pipeline = pipeline.webp({ quality: quality.webp });
              break;
            case 'jpeg':
              pipeline = pipeline.jpeg({
                quality: quality.jpeg,
                progressive: true,
                mozjpeg: true,
              });
              break;
          }

          await pipeline.toFile(outputPath);
          optimized[format][sizeName] = `/optimized/${outputFilename}`;
        }
      }

      return {
        original: inputPath,
        optimized: optimized as Record<ImageFormat, Record<ImageSize, string>>,
        metadata,
      };
    } catch (error) {
      console.error('[ImageOptimizer] Failed to optimize image:', error);
      throw error;
    }
  }

  /**
   * Generate responsive image sources for HTML picture element
   */
  generatePictureSources(
    optimizedImages: Record<ImageFormat, Record<ImageSize, string>>,
    sizes: string = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'
  ): Array<{ media?: string; srcSet: string; type: string; sizes?: string }> {
    const sources: Array<{
      media?: string;
      srcSet: string;
      type: string;
      sizes?: string;
    }> = [];

    // Generate sources for each format (AVIF first for better compression)
    for (const format of ['avif', 'webp', 'jpeg'] as const) {
      if (optimizedImages[format]) {
        const srcSet = Object.entries(optimizedImages[format])
          .map(
            ([size, url]) =>
              `${url} ${IMAGE_CONFIG.sizes[size as ImageSize].width}w`
          )
          .join(', ');

        sources.push({
          srcSet,
          type: `image/${format}`,
          sizes,
        });
      }
    }

    return sources;
  }

  /**
   * Batch process multiple images
   */
  async batchOptimize(
    images: Array<{ inputPath: string; filename: string }>,
    options: {
      sizes?: ImageSize[];
      formats?: ImageFormat[];
      concurrency?: number;
    } = {}
  ): Promise<
    Array<{
      filename: string;
      success: boolean;
      result?: {
        original: string;
        optimized: Record<ImageFormat, Record<ImageSize, string>>;
        metadata: Record<string, unknown>;
      };
      error?: string;
    }>
  > {
    const { concurrency = 3 } = options;
    const results: Array<{
      filename: string;
      success: boolean;
      result?: {
        original: string;
        optimized: Record<ImageFormat, Record<ImageSize, string>>;
        metadata: Record<string, unknown>;
      };
      error?: string;
    }> = [];

    // Process in batches to avoid overwhelming the system
    for (let i = 0; i < images.length; i += concurrency) {
      const batch = images.slice(i, i + concurrency);
      const batchPromises = batch.map(async image => {
        try {
          const result = await this.optimizeImage(
            image.inputPath,
            image.filename,
            options
          );
          return { filename: image.filename, success: true, result };
        } catch (error) {
          return {
            filename: image.filename,
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      });

      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);
    }

    return results;
  }

  /**
   * Clean up old optimized images
   */
  async cleanup(maxAge: number = 7 * 24 * 60 * 60 * 1000): Promise<void> {
    try {
      const files = await fs.readdir(this.outputDir);
      const now = Date.now();

      for (const file of files) {
        const filePath = path.join(this.outputDir, file);
        const stats = await fs.stat(filePath);

        if (now - stats.mtime.getTime() > maxAge) {
          await fs.unlink(filePath);
          console.log(`[ImageOptimizer] Cleaned up old file: ${file}`);
        }
      }
    } catch (error) {
      console.error('[ImageOptimizer] Cleanup failed:', error);
    }
  }
}

/**
 * Next.js Image component helper
 */
export function generateImageProps(
  optimizedImages: Record<ImageFormat, Record<ImageSize, string>>,
  alt: string,
  priority = false
): {
  src: string;
  alt: string;
  width: number;
  height: number;
  priority: boolean;
  srcSet?: string;
  sizes?: string;
} {
  // Use the largest available image as fallback
  const fallbackFormat = 'jpeg';
  const fallbackSize = 'large';
  const fallbackImage =
    optimizedImages[fallbackFormat]?.[fallbackSize] ||
    Object.values(optimizedImages)[0]?.[fallbackSize];

  if (!fallbackImage) {
    throw new Error('No optimized images available');
  }

  const { width, height } = IMAGE_CONFIG.sizes[fallbackSize];

  return {
    src: fallbackImage,
    alt,
    width,
    height,
    priority,
    sizes: '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
  };
}

/**
 * CDN integration utilities
 */
export class CDNManager {
  private cdnUrl: string;

  constructor(cdnUrl?: string) {
    this.cdnUrl = cdnUrl || process.env.CDN_URL || '';
  }

  /**
   * Upload optimized images to CDN
   */
  async uploadImages(
    images: Record<ImageFormat, Record<ImageSize, string>>,
    folder = 'dropzone-images'
  ): Promise<Record<ImageFormat, Record<ImageSize, string>>> {
    if (!this.cdnUrl) {
      return images; // Return original paths if no CDN configured
    }

    const cdnImages: Record<string, Record<string, string>> = {};

    for (const [format, sizeImages] of Object.entries(images)) {
      cdnImages[format] = {};

      for (const [size, localPath] of Object.entries(sizeImages)) {
        // This would implement actual CDN upload logic
        // For now, just prefix with CDN URL
        const filename = path.basename(localPath);
        const cdnPath = `${this.cdnUrl}/${folder}/${filename}`;
        cdnImages[format][size] = cdnPath;
      }
    }

    return cdnImages as Record<ImageFormat, Record<ImageSize, string>>;
  }

  /**
   * Generate CDN URLs with transformations
   */
  generateTransformUrl(
    imagePath: string,
    transformations: {
      width?: number;
      height?: number;
      format?: ImageFormat;
      quality?: number;
    } = {}
  ): string {
    if (!this.cdnUrl) {
      return imagePath;
    }

    const { width, height, format, quality } = transformations;
    const params = new URLSearchParams();

    if (width) params.append('w', width.toString());
    if (height) params.append('h', height.toString());
    if (format) params.append('f', format);
    if (quality) params.append('q', quality.toString());

    const queryString = params.toString();
    return `${this.cdnUrl}${imagePath}${queryString ? `?${queryString}` : ''}`;
  }
}

/**
 * Image caching utilities
 */
export const imageCache = {
  async getOptimizedImages(
    originalPath: string
  ): Promise<Record<ImageFormat, Record<ImageSize, string>> | null> {
    const cacheKey = generateCacheKey('image', 'optimized', originalPath);
    return getCache(cacheKey);
  },

  async setOptimizedImages(
    originalPath: string,
    optimizedImages: Record<ImageFormat, Record<ImageSize, string>>,
    ttl = CACHE_TTL.WEEKLY
  ): Promise<void> {
    const cacheKey = generateCacheKey('image', 'optimized', originalPath);
    return setCache(cacheKey, optimizedImages, ttl);
  },
};

/**
 * Lazy loading utilities
 */
export function generateLazyLoadScript(): string {
  return `
    // Intersection Observer for lazy loading
    if ('IntersectionObserver' in window) {
      const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const img = entry.target;
            img.src = img.dataset.src;
            img.srcset = img.dataset.srcset || '';
            img.classList.remove('lazy');
            imageObserver.unobserve(img);
          }
        });
      });

      document.querySelectorAll('img[data-src]').forEach(img => {
        imageObserver.observe(img);
      });
    }
  `;
}

// Singleton instances
export const imageProcessor = ImageProcessor.getInstance();
export const cdnManager = new CDNManager();
