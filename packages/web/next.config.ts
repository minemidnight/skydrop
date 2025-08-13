import type { NextConfig } from 'next';
import crypto from 'crypto';
import { PrismaPlugin } from '@prisma/nextjs-monorepo-workaround-plugin';

const nextConfig: NextConfig = {
  // Performance optimizations
  compress: true,
  poweredByHeader: false,

  // Disable ESLint during builds to avoid noisy plugin warnings in CI
  eslint: {
    ignoreDuringBuilds: true,
  },

  // Output configuration (removed 'standalone' for Vercel compatibility)
  // output: 'standalone', // Uncomment for Docker/Kubernetes deployment

  // Development server configuration
  ...(process.env.NODE_ENV === 'development' &&
    {
      // Use custom port for development to avoid conflicts
      // Port is set via environment variable (PORT=47200)
    }),

  // Server external packages (moved from experimental)
  // serverExternalPackages: ['@prisma/client'], // Commented out to avoid conflict with Turbopack

  // Enable Turbopack for both dev and build (2025 GA - 100% compatibility)
  turbopack: {
    rules: {
      '*.svg': {
        loaders: ['@svgr/webpack'],
        as: '*.js',
      },
    },
    resolveAlias: {
      canvas: './empty-module.js',
    },
  },

  // Advanced experimental features for 2025
  experimental: {
    // React Compiler for automatic optimization
    reactCompiler: true,

    // Package import optimizations (2025 expanded list)
    optimizePackageImports: [
      'react-leaflet',
      'leaflet',
      'react-hook-form',
      'zod',
      'zustand',
      'axios',
      'ioredis',
      'supercluster',
      '@prisma/client',
    ],

    // 2025: Enable modern optimizations
    optimisticClientCache: true,

    // Memory and performance optimizations
    memoryBasedWorkersCount: true,
    webVitalsAttribution: ['CLS', 'LCP', 'FCP', 'FID', 'TTFB', 'INP'],

    // 2025: Advanced caching strategies
    staleTimes: {
      dynamic: 30, // 30 seconds for dynamic routes
      static: 180, // 3 minutes for static routes
    },

    // 2025: Improved tree shaking
    optimizeServerReact: true,
  },

  // Image optimization for 2025
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 31536000, // 1 year
    dangerouslyAllowSVG: false,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },

  // Webpack fallback configuration (only used when Turbopack falls back to webpack)
  webpack: (config, { dev, isServer: _isServer }) => {
    // Prisma monorepo workaround - ensures engine files are included
    config.plugins = [...config.plugins, new PrismaPlugin()];

    // Production optimizations
    if (!dev) {
      config.optimization.splitChunks = {
        chunks: 'all',
        cacheGroups: {
          framework: {
            chunks: 'all',
            name: 'framework',
            test: /(?<!node_modules.*)[\\/]node_modules[\\/](react|react-dom|scheduler|prop-types|use-subscription)[\\/]/,
            priority: 40,
            enforce: true,
          },
          lib: {
            test(module: any) {
              return (
                module.size() > 160000 &&
                /node_modules[/\\]/.test(module.identifier())
              );
            },
            name(module: any) {
              const hash = crypto.createHash('sha1');
              if (module.libIdent) {
                hash.update(module.libIdent({ context: config.context }));
              } else {
                hash.update(module.identifier());
              }
              return hash.digest('hex').substring(0, 8);
            },
            priority: 30,
            minChunks: 1,
            reuseExistingChunk: true,
          },
        },
      };
    }

    return config;
  },

  // Security and performance headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          // Security headers
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value:
              'camera=(), microphone=(), geolocation=(), browsing-topics=()',
          },
          // Performance hints
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
        ],
      },
      // PWA manifest
      {
        source: '/manifest.json',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/manifest+json',
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // Service Worker
      {
        source: '/sw.js',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/javascript',
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
          {
            key: 'Service-Worker-Allowed',
            value: '/',
          },
        ],
      },
      // API caching
      {
        source: '/api/health',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
        ],
      },
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, s-maxage=60, stale-while-revalidate=300',
          },
        ],
      },
      // Static assets
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // Public static files
      {
        source: '/icons/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },

  // Redirects for SEO and UX
  async redirects() {
    return [
      {
        source: '/dropzones',
        destination: '/',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
