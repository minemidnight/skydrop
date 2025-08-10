/**
 * Performance monitoring and optimization utilities
 * Tracks Core Web Vitals, API response times, and system metrics
 */

// Performance metrics tracking
export interface PerformanceMetric {
  name: string;
  value: number;
  timestamp: number;
  metadata?: Record<string, unknown>;
}

export interface WebVitalsMetric extends PerformanceMetric {
  rating: 'good' | 'needs-improvement' | 'poor';
  delta?: number;
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private vitals: WebVitalsMetric[] = [];
  private apiMetrics: Map<
    string,
    { count: number; totalTime: number; avgTime: number }
  > = new Map();

  /**
   * Record a performance metric
   */
  recordMetric(
    name: string,
    value: number,
    metadata?: Record<string, unknown>
  ): void {
    this.metrics.push({
      name,
      value,
      timestamp: Date.now(),
      metadata,
    });

    // Keep only last 1000 metrics to prevent memory leaks
    if (this.metrics.length > 1000) {
      this.metrics = this.metrics.slice(-1000);
    }
  }

  /**
   * Record Web Vitals metric
   */
  recordWebVital(
    name: string,
    value: number,
    rating: 'good' | 'needs-improvement' | 'poor',
    delta?: number
  ): void {
    const vital: WebVitalsMetric = {
      name,
      value,
      timestamp: Date.now(),
      rating,
      delta,
    };

    this.vitals.push(vital);

    // Keep only last 100 vitals
    if (this.vitals.length > 100) {
      this.vitals = this.vitals.slice(-100);
    }

    // Send to analytics if configured
    this.sendToAnalytics(vital);
  }

  /**
   * Record API performance
   */
  recordApiCall(endpoint: string, duration: number, success: boolean): void {
    const existing = this.apiMetrics.get(endpoint) || {
      count: 0,
      totalTime: 0,
      avgTime: 0,
    };
    const newCount = existing.count + 1;
    const newTotalTime = existing.totalTime + duration;
    const newAvgTime = newTotalTime / newCount;

    this.apiMetrics.set(endpoint, {
      count: newCount,
      totalTime: newTotalTime,
      avgTime: newAvgTime,
    });

    // Record as general metric
    this.recordMetric(`api.${endpoint}`, duration, { success });

    // Log slow API calls
    if (duration > 1000) {
      console.warn(
        `[Performance] Slow API call: ${endpoint} took ${duration}ms`
      );
    }
  }

  /**
   * Get performance summary
   */
  getSummary(): {
    metrics: PerformanceMetric[];
    vitals: WebVitalsMetric[];
    api: Record<string, { count: number; totalTime: number; avgTime: number }>;
    system: {
      memory?: Record<string, unknown>;
      timing?: PerformanceTiming;
      navigation?: PerformanceNavigationTiming;
    };
  } {
    return {
      metrics: this.metrics.slice(-50), // Last 50 metrics
      vitals: this.vitals.slice(-10), // Last 10 vitals
      api: Object.fromEntries(this.apiMetrics.entries()),
      system: this.getSystemMetrics(),
    };
  }

  /**
   * Get system performance metrics
   */
  private getSystemMetrics(): {
    memory?: Record<string, unknown>;
    timing?: PerformanceTiming;
    navigation?: PerformanceNavigationTiming;
  } {
    if (typeof window === 'undefined') return {};

    const system: {
      memory?: Record<string, unknown>;
      timing?: PerformanceTiming;
      navigation?: PerformanceNavigationTiming;
    } = {};

    // Memory information (Chrome only)
    if ('memory' in performance) {
      system.memory = (
        performance as Performance & { memory: Record<string, unknown> }
      ).memory;
    }

    // Navigation timing
    if (performance.timing) {
      system.timing = performance.timing;
    }

    // Navigation timing API 2
    if (performance.getEntriesByType) {
      const navEntries = performance.getEntriesByType(
        'navigation'
      ) as PerformanceNavigationTiming[];
      if (navEntries.length > 0) {
        system.navigation = navEntries[0];
      }
    }

    return system;
  }

  /**
   * Send metrics to analytics service
   */
  private sendToAnalytics(vital: WebVitalsMetric): void {
    if (typeof window !== 'undefined' && 'gtag' in window) {
      (
        window as Window & {
          gtag: (
            command: string,
            eventName: string,
            parameters: Record<string, unknown>
          ) => void;
        }
      ).gtag('event', vital.name, {
        event_category: 'Web Vitals',
        value: Math.round(
          vital.name === 'CLS' ? vital.value * 1000 : vital.value
        ),
        custom_parameter_rating: vital.rating,
        non_interaction: true,
      });
    }

    // Send to custom analytics endpoint
    if (typeof fetch !== 'undefined') {
      fetch('/api/analytics/vitals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(vital),
      }).catch(error => {
        console.error('[Performance] Failed to send vitals:', error);
      });
    }
  }

  /**
   * Clear all metrics
   */
  clear(): void {
    this.metrics = [];
    this.vitals = [];
    this.apiMetrics.clear();
  }
}

// Singleton instance
export const performanceMonitor = new PerformanceMonitor();

/**
 * Web Vitals measurement utilities
 */
export function initWebVitals(): void {
  if (typeof window === 'undefined') return;

  // Cumulative Layout Shift (CLS)
  let clsValue = 0;
  let clsEntries: PerformanceEntry[] = [];
  // clsEntries used to track cumulative layout shift entries
  console.debug('[WebVitals] CLS entries initialized:', clsEntries.length);
  let sessionValue = 0;
  let sessionEntries: PerformanceEntry[] = [];

  const getCLS = (onPerfEntry?: (entry: PerformanceEntry) => void) => {
    try {
      const entryHandler = (list: PerformanceObserverEntryList) => {
        for (const entry of list.getEntries() as PerformanceEntry[]) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          if (!(entry as any).hadRecentInput) {
            const firstSessionEntry = sessionEntries[0];
            const lastSessionEntry = sessionEntries[sessionEntries.length - 1];

            if (
              sessionValue &&
              lastSessionEntry &&
              firstSessionEntry &&
              entry.startTime - lastSessionEntry.startTime < 1000 &&
              entry.startTime - firstSessionEntry.startTime < 5000
            ) {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              sessionValue += (entry as any).value;
              sessionEntries.push(entry);
            } else {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              sessionValue = (entry as any).value;
              sessionEntries = [entry];
            }

            if (sessionValue > clsValue) {
              clsValue = sessionValue;
              clsEntries = [...sessionEntries];

              const rating =
                clsValue < 0.1
                  ? 'good'
                  : clsValue < 0.25
                    ? 'needs-improvement'
                    : 'poor';
              performanceMonitor.recordWebVital('CLS', clsValue, rating);
              onPerfEntry?.(entry);
            }
          }
        }
      };

      const observer = new PerformanceObserver(entryHandler);
      observer.observe({ type: 'layout-shift', buffered: true });

      return observer;
    } catch (e) {
      console.error('[WebVitals] CLS measurement failed:', e);
      return null;
    }
  };

  // First Input Delay (FID)
  const getFID = (onPerfEntry?: (entry: PerformanceEntry) => void) => {
    try {
      const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries() as PerformanceEntry[]) {
          const performanceEntry = entry as PerformanceNavigationTiming & {
            processingStart?: number;
          };
          const processingTime =
            (performanceEntry.processingStart || 0) - entry.startTime;
          const rating =
            processingTime < 100
              ? 'good'
              : processingTime < 300
                ? 'needs-improvement'
                : 'poor';

          performanceMonitor.recordWebVital('FID', processingTime, rating);
          onPerfEntry?.(entry);
        }
      });

      observer.observe({ type: 'first-input', buffered: true });
      return observer;
    } catch (e) {
      console.error('[WebVitals] FID measurement failed:', e);
      return null;
    }
  };

  // Largest Contentful Paint (LCP)
  const getLCP = (onPerfEntry?: (entry: PerformanceEntry) => void) => {
    try {
      const observer = new PerformanceObserver(list => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        
        if (!lastEntry) return;

        const rating =
          lastEntry.startTime < 2500
            ? 'good'
            : lastEntry.startTime < 4000
              ? 'needs-improvement'
              : 'poor';

        performanceMonitor.recordWebVital('LCP', lastEntry.startTime, rating);
        onPerfEntry?.(lastEntry);
      });

      observer.observe({ type: 'largest-contentful-paint', buffered: true });
      return observer;
    } catch (e) {
      console.error('[WebVitals] LCP measurement failed:', e);
      return null;
    }
  };

  // First Contentful Paint (FCP)
  const getFCP = (onPerfEntry?: (entry: PerformanceEntry) => void) => {
    try {
      const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'first-contentful-paint') {
            const rating =
              entry.startTime < 1800
                ? 'good'
                : entry.startTime < 3000
                  ? 'needs-improvement'
                  : 'poor';

            performanceMonitor.recordWebVital('FCP', entry.startTime, rating);
            onPerfEntry?.(entry);
          }
        }
      });

      observer.observe({ type: 'paint', buffered: true });
      return observer;
    } catch (e) {
      console.error('[WebVitals] FCP measurement failed:', e);
      return null;
    }
  };

  // Time to First Byte (TTFB)
  const getTTFB = (onPerfEntry?: (entry: PerformanceEntry) => void) => {
    try {
      const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries() as PerformanceEntry[]) {
          const navigationEntry = entry as PerformanceNavigationTiming;
          const rating =
            navigationEntry.responseStart < 800
              ? 'good'
              : navigationEntry.responseStart < 1800
                ? 'needs-improvement'
                : 'poor';

          performanceMonitor.recordWebVital(
            'TTFB',
            navigationEntry.responseStart,
            rating
          );
          onPerfEntry?.(entry);
        }
      });

      observer.observe({ type: 'navigation', buffered: true });
      return observer;
    } catch (e) {
      console.error('[WebVitals] TTFB measurement failed:', e);
      return null;
    }
  };

  // Initialize all measurements
  getCLS();
  getFID();
  getLCP();
  getFCP();
  getTTFB();
}

/**
 * API performance monitoring wrapper
 */
export function withPerformanceMonitoring<T>(
  name: string,
  fn: () => Promise<T>
): Promise<T> {
  return new Promise<T>(async (resolve, reject) => {
    const startTime = Date.now();

    try {
      const result = await fn();
      const duration = Date.now() - startTime;
      performanceMonitor.recordApiCall(name, duration, true);
      resolve(result);
    } catch (error) {
      const duration = Date.now() - startTime;
      performanceMonitor.recordApiCall(name, duration, false);
      reject(error);
    }
  });
}

/**
 * Resource loading optimization
 */
export const resourceOptimizer = {
  /**
   * Preload critical resources
   */
  preloadCriticalResources(): void {
    if (typeof document === 'undefined') return;

    const criticalResources = [
      { href: '/api/dropzones/markers', as: 'fetch' },
      { href: '/api/currency/rates', as: 'fetch' },
    ];

    criticalResources.forEach(({ href, as }) => {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.href = href;
      link.as = as;
      document.head.appendChild(link);
    });
  },

  /**
   * Prefetch likely next pages
   */
  prefetchRoutes(routes: string[]): void {
    if (typeof document === 'undefined') return;

    routes.forEach(route => {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = route;
      document.head.appendChild(link);
    });
  },

  /**
   * Lazy load non-critical JavaScript
   */
  lazyLoadScript(src: string, onLoad?: () => void): Promise<void> {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;

      script.onload = () => {
        onLoad?.();
        resolve();
      };

      script.onerror = reject;
      document.head.appendChild(script);
    });
  },
};

/**
 * Bundle analysis utilities
 */
export const bundleAnalyzer = {
  /**
   * Analyze bundle size in development
   */
  analyzeBundleSize(): void {
    if (process.env.NODE_ENV !== 'development') return;

    const observer = new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        if (entry.name.includes('chunk') || entry.name.includes('bundle')) {
          const resourceEntry = entry as PerformanceResourceTiming;
          console.log(
            `[Bundle] ${entry.name}: ${(resourceEntry.transferSize / 1024).toFixed(2)}KB`
          );
        }
      }
    });

    observer.observe({ entryTypes: ['resource'] });
  },

  /**
   * Track code splitting effectiveness
   */
  trackCodeSplitting(): void {
    if (typeof window === 'undefined') return;

    const observer = new PerformanceObserver(list => {
      const jsEntries = list
        .getEntries()
        .filter(entry => entry.name.endsWith('.js'));
      const totalSize = jsEntries.reduce((sum, entry) => {
        const resourceEntry = entry as PerformanceResourceTiming;
        return sum + (resourceEntry.transferSize || 0);
      }, 0);

      performanceMonitor.recordMetric('bundle.totalSize', totalSize);
      performanceMonitor.recordMetric('bundle.chunkCount', jsEntries.length);
    });

    observer.observe({ entryTypes: ['resource'] });
  },
};

/**
 * Performance optimization recommendations
 */
export function getPerformanceRecommendations(): string[] {
  const recommendations: string[] = [];
  const summary = performanceMonitor.getSummary();

  // Check Web Vitals
  const latestVitals = summary.vitals.slice(-3);

  latestVitals.forEach(vital => {
    if (vital.rating === 'poor') {
      switch (vital.name) {
        case 'CLS':
          recommendations.push(
            'Optimize layout stability by reserving space for images and ads'
          );
          break;
        case 'FID':
          recommendations.push(
            'Reduce JavaScript execution time and break up long tasks'
          );
          break;
        case 'LCP':
          recommendations.push(
            'Optimize largest contentful element loading (images, text blocks)'
          );
          break;
        case 'FCP':
          recommendations.push(
            'Reduce render-blocking resources and optimize critical rendering path'
          );
          break;
        case 'TTFB':
          recommendations.push(
            'Optimize server response time and reduce network latency'
          );
          break;
      }
    }
  });

  // Check API performance
  Object.entries(summary.api).forEach(([endpoint, metrics]) => {
    if (metrics.avgTime > 1000) {
      recommendations.push(
        `Optimize ${endpoint} API endpoint (avg: ${metrics.avgTime.toFixed(0)}ms)`
      );
    }
  });

  // Check memory usage
  if (summary.system.memory) {
    const memory = summary.system.memory as {
      usedJSHeapSize?: number;
      totalJSHeapSize?: number;
    };
    if (memory.usedJSHeapSize && memory.totalJSHeapSize) {
      const memoryRatio = memory.usedJSHeapSize / memory.totalJSHeapSize;
      if (memoryRatio > 0.8) {
        recommendations.push(
          'High memory usage detected - check for memory leaks'
        );
      }
    }
  }

  return recommendations;
}
