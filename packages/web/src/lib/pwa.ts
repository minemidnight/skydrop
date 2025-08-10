/**
 * PWA utilities for service worker registration, installation prompts,
 * and offline functionality
 */

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let isInstallable = false;

/**
 * Register the service worker
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    console.log('[PWA] Service Workers not supported');
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
      updateViaCache: 'none', // Always check for updates
    });

    console.log('[PWA] Service Worker registered:', registration.scope);

    // Check for service worker updates
    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing;
      if (newWorker) {
        newWorker.addEventListener('statechange', () => {
          if (
            newWorker.state === 'installed' &&
            navigator.serviceWorker.controller
          ) {
            // New service worker installed, show update notification
            showUpdateNotification();
          }
        });
      }
    });

    // Handle controlled by service worker
    if (navigator.serviceWorker.controller) {
      console.log('[PWA] Page is controlled by service worker');
    }

    return registration;
  } catch (error) {
    console.error('[PWA] Service Worker registration failed:', error);
    return null;
  }
}

/**
 * Show update notification when new service worker is available
 */
function showUpdateNotification() {
  // You could show a toast or modal here
  console.log('[PWA] New version available, reload to update');

  // Auto-reload after a delay (optional)
  if (confirm('New version available! Reload to update?')) {
    window.location.reload();
  }
}

/**
 * Initialize PWA installation prompt handling
 */
export function initInstallPrompt(): void {
  if (typeof window === 'undefined') return;

  // Listen for install prompt
  window.addEventListener('beforeinstallprompt', e => {
    console.log('[PWA] Install prompt triggered');
    e.preventDefault();
    deferredPrompt = e;
    isInstallable = true;

    // Show custom install UI
    showInstallPrompt();
  });

  // Listen for app installed
  window.addEventListener('appinstalled', () => {
    console.log('[PWA] App installed successfully');
    deferredPrompt = null;
    isInstallable = false;
    hideInstallPrompt();

    // Track installation analytics
    trackPWAInstall();
  });
}

/**
 * Show custom install prompt UI
 */
function showInstallPrompt(): void {
  // Create or show install banner
  const banner =
    document.getElementById('install-banner') || createInstallBanner();
  banner.style.display = 'block';

  // Auto-hide after 10 seconds
  setTimeout(() => {
    if (banner && isInstallable) {
      banner.style.display = 'none';
    }
  }, 10000);
}

/**
 * Hide install prompt UI
 */
function hideInstallPrompt(): void {
  const banner = document.getElementById('install-banner');
  if (banner) {
    banner.style.display = 'none';
  }
}

/**
 * Create install banner element
 */
function createInstallBanner(): HTMLElement {
  const banner = document.createElement('div');
  banner.id = 'install-banner';
  banner.className =
    'fixed bottom-4 left-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg flex items-center justify-between z-50 max-w-md mx-auto';
  banner.innerHTML = `
    <div class="flex items-center space-x-3">
      <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 2L2 7v10c0 5.55 3.84 9.739 9 11 5.16-1.261 9-5.45 9-11V7l-10-5z"/>
      </svg>
      <div>
        <div class="font-medium">Install SkyDrop</div>
        <div class="text-sm opacity-90">Add to home screen for quick access</div>
      </div>
    </div>
    <div class="flex space-x-2">
      <button id="install-button" class="bg-white text-blue-600 px-3 py-1 rounded text-sm font-medium hover:bg-blue-50">
        Install
      </button>
      <button id="dismiss-button" class="text-white/80 hover:text-white">
        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
        </svg>
      </button>
    </div>
  `;

  // Add event listeners
  const installButton = banner.querySelector(
    '#install-button'
  ) as HTMLButtonElement;
  const dismissButton = banner.querySelector(
    '#dismiss-button'
  ) as HTMLButtonElement;

  installButton?.addEventListener('click', promptInstall);
  dismissButton?.addEventListener('click', () => {
    banner.style.display = 'none';
    // Don't show again for this session
    sessionStorage.setItem('installPromptDismissed', 'true');
  });

  document.body.appendChild(banner);
  return banner;
}

/**
 * Trigger the install prompt
 */
export async function promptInstall(): Promise<void> {
  if (!deferredPrompt) {
    console.log('[PWA] Install prompt not available');
    return;
  }

  try {
    // Show the prompt
    await deferredPrompt.prompt();

    // Wait for user response
    const choiceResult = await deferredPrompt.userChoice;
    console.log('[PWA] Install choice:', choiceResult.outcome);

    if (choiceResult.outcome === 'accepted') {
      trackPWAInstall();
    }

    // Clear the prompt
    deferredPrompt = null;
    isInstallable = false;
    hideInstallPrompt();
  } catch (error) {
    console.error('[PWA] Install prompt failed:', error);
  }
}

/**
 * Check if app can be installed
 */
export function canInstall(): boolean {
  return isInstallable;
}

/**
 * Check if app is currently installed
 */
export function isAppInstalled(): boolean {
  if (typeof window === 'undefined') return false;

  // Check if running in standalone mode
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true ||
    document.referrer.includes('android-app://') ||
    window.location.search.includes('standalone=true')
  );
}

/**
 * Get app installation status
 */
export function getInstallationStatus(): {
  isInstalled: boolean;
  canInstall: boolean;
  platform: string;
} {
  const userAgent = typeof window !== 'undefined' ? navigator.userAgent : '';
  let platform = 'unknown';

  if (/iPad|iPhone|iPod/.test(userAgent)) {
    platform = 'ios';
  } else if (/Android/.test(userAgent)) {
    platform = 'android';
  } else if (/Windows/.test(userAgent)) {
    platform = 'windows';
  } else if (/Macintosh/.test(userAgent)) {
    platform = 'macos';
  } else {
    platform = 'web';
  }

  return {
    isInstalled: isAppInstalled(),
    canInstall: canInstall(),
    platform,
  };
}

/**
 * Track PWA installation for analytics
 */
function trackPWAInstall(): void {
  // Implement your analytics tracking here
  console.log('[PWA] Tracking installation');

  // Example: Send to analytics service
  if (typeof window !== 'undefined' && 'gtag' in window) {
    (
      window as typeof window & {
        gtag: (
          command: string,
          action: string,
          parameters: Record<string, unknown>
        ) => void;
      }
    ).gtag('event', 'pwa_install', {
      event_category: 'PWA',
      event_label: 'Installation',
    });
  }
}

/**
 * Store offline form data for background sync
 */
export async function storeOfflineSubmission(
  type: 'dropzone' | 'review',
  data: unknown
): Promise<void> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    throw new Error('IndexedDB not supported');
  }

  const storeName = `${type}-submissions`;

  return new Promise((resolve, reject) => {
    const request = indexedDB.open('skydrop-offline', 1);

    request.onerror = () => reject(request.error);

    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);

      const submission = {
        id: Date.now().toString(),
        data,
        timestamp: new Date().toISOString(),
      };

      const addRequest = store.add(submission);

      addRequest.onsuccess = () => {
        console.log(`[PWA] Stored offline ${type} submission:`, submission.id);

        // Register for background sync
        if ('serviceWorker' in navigator && 'serviceWorker' in window) {
          navigator.serviceWorker.ready
            .then(registration => {
              // Check if sync is supported
              if ('sync' in registration) {
                return (
                  registration as ServiceWorkerRegistration & {
                    sync: { register: (tag: string) => Promise<void> };
                  }
                ).sync.register(`submit-${type}`);
              }
              return Promise.resolve(); // Return resolved promise for other cases
            })
            .catch(console.error);
        }

        resolve();
      };

      addRequest.onerror = () => reject(addRequest.error);
    };

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(storeName)) {
        db.createObjectStore(storeName, { keyPath: 'id' });
      }
    };
  });
}

/**
 * Check network connectivity
 */
export function isOnline(): boolean {
  return typeof navigator !== 'undefined' ? navigator.onLine : true;
}

/**
 * Listen for network changes
 */
export function onNetworkChange(
  callback: (isOnline: boolean) => void
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleOnline = () => callback(true);
  const handleOffline = () => callback(false);

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);

  // Return cleanup function
  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}

/**
 * Get PWA display mode
 */
export function getDisplayMode(): string {
  if (typeof window === 'undefined') return 'browser';

  if (window.matchMedia('(display-mode: standalone)').matches) {
    return 'standalone';
  }
  if (window.matchMedia('(display-mode: minimal-ui)').matches) {
    return 'minimal-ui';
  }
  if (window.matchMedia('(display-mode: fullscreen)').matches) {
    return 'fullscreen';
  }

  return 'browser';
}

/**
 * Update PWA cache programmatically
 */
export async function updateCache(urls: string[]): Promise<void> {
  if (!('serviceWorker' in navigator)) return;

  try {
    const registration = await navigator.serviceWorker.ready;
    if (registration.active) {
      // Send message to service worker to update cache
      registration.active.postMessage({
        type: 'UPDATE_CACHE',
        urls,
      });
    }
  } catch (error) {
    console.error('[PWA] Failed to update cache:', error);
  }
}
