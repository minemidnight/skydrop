'use client';

import { useEffect } from 'react';
import {
  initWebVitals,
  resourceOptimizer,
  bundleAnalyzer,
} from '@/lib/performance';

export default function PerformanceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    // Initialize Web Vitals tracking
    initWebVitals();

    // Preload critical resources
    resourceOptimizer.preloadCriticalResources();

    // Track bundle analysis in development
    if (process.env.NODE_ENV === 'development') {
      bundleAnalyzer.analyzeBundleSize();
      bundleAnalyzer.trackCodeSplitting();
    }

    // Prefetch likely next pages based on current route
    const currentPath = window.location.pathname;
    const prefetchRoutes: string[] = [];

    if (currentPath === '/') {
      // From homepage, users likely go to dropzone pages or submit
      prefetchRoutes.push('/submit', '/api/dropzones/markers');
    } else if (currentPath.startsWith('/dropzone/')) {
      // From dropzone page, users might go to other dropzones or submit reviews
      prefetchRoutes.push('/', '/submit');
    }

    if (prefetchRoutes.length > 0) {
      // Delay prefetching to not interfere with current page load
      setTimeout(() => {
        resourceOptimizer.prefetchRoutes(prefetchRoutes);
      }, 2000);
    }

    // Performance monitoring reporting
    const reportPerformance = () => {
      // Report to analytics every 30 seconds
      const interval = setInterval(() => {
        // This would send performance data to your analytics service
        console.log('[Performance] Periodic report sent');
      }, 30000);

      return () => clearInterval(interval);
    };

    const cleanup = reportPerformance();

    return () => {
      cleanup();
    };
  }, []);

  return <>{children}</>;
}
