interface LighthouseConfig {
  ci: {
    collect: {
      url: string[];
      startServerCommand: string;
      startServerReadyPattern: string;
      startServerReadyTimeout: number;
      numberOfRuns: number;
      settings: {
        preset: string;
        chromeFlags: string;
        skipAudits: string[];
        onlyCategories: string[];
      };
    };
    assert: {
      assertions: Record<
        string,
        string | [string, { minScore?: number; maxNumericValue?: number }]
      >;
    };
    upload: {
      target: string;
    };
    server: {
      port: number;
      storage: {
        storageMethod: string;
        storagePath: string;
      };
    };
  };
}

const config: LighthouseConfig = {
  ci: {
    collect: {
      url: [
        'http://localhost:47200/',
        'http://localhost:47200/dropzone/1',
        'http://localhost:47200/?search=skydive',
        'http://localhost:47200/submit',
      ],
      startServerCommand: 'pnpm start',
      startServerReadyPattern: 'Ready on',
      startServerReadyTimeout: 30000,
      numberOfRuns: 3,
      settings: {
        preset: 'desktop',
        chromeFlags: '--no-sandbox --disable-dev-shm-usage',
        // Disable certain audits that aren't relevant for testing
        skipAudits: ['canonical', 'uses-http2', 'redirects-http'],
        // Only run performance, accessibility, best-practices, SEO
        onlyCategories: [
          'performance',
          'accessibility',
          'best-practices',
          'seo',
        ],
      },
    },
    assert: {
      assertions: {
        // Performance thresholds
        'categories:performance': ['warn', { minScore: 0.8 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['warn', { minScore: 0.8 }],
        'categories:seo': ['warn', { minScore: 0.8 }],

        // Core Web Vitals
        'first-contentful-paint': ['warn', { maxNumericValue: 2000 }],
        'largest-contentful-paint': ['warn', { maxNumericValue: 2500 }],
        'cumulative-layout-shift': ['warn', { maxNumericValue: 0.1 }],
        'speed-index': ['warn', { maxNumericValue: 2500 }],
        interactive: ['warn', { maxNumericValue: 3500 }],

        // Accessibility
        'color-contrast': 'error',
        'image-alt': 'error',
        label: 'error',
        'link-name': 'error',
        'button-name': 'error',
        'aria-allowed-attr': 'error',
        'aria-required-children': 'error',
        'aria-required-parent': 'error',
        'aria-roles': 'error',
        'aria-valid-attr': 'error',
        'aria-valid-attr-value': 'error',
        'duplicate-id-aria': 'error',
        'heading-order': 'warn',
        'landmark-one-main': 'error',
        'meta-viewport': 'error',
        'skip-link': 'warn',
        tabindex: 'error',

        // Best Practices
        'uses-https': 'warn',
        'no-vulnerable-libraries': 'error',
        'csp-xss': 'warn',

        // SEO
        'meta-description': 'warn',
        'document-title': 'error',
        'html-has-lang': 'error',
        'html-lang-valid': 'error',
        'robots-txt': 'warn',
      },
    },
    upload: {
      target: 'temporary-public-storage',
    },
    server: {
      port: 9009,
      storage: {
        storageMethod: 'filesystem',
        storagePath: './.lighthouseci',
      },
    },
  },
};

export default config;
