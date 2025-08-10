'use client';

import { useEffect, useState } from 'react';
import {
  registerServiceWorker,
  initInstallPrompt,
  getInstallationStatus,
  onNetworkChange,
} from '@/lib/pwa';

interface PWAContextType {
  isInstalled: boolean;
  canInstall: boolean;
  isOnline: boolean;
  platform: string;
  isLoading: boolean;
}

export default function PWAProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [pwaStatus, setPwaStatus] = useState<PWAContextType>({
    isInstalled: false,
    canInstall: false,
    isOnline: true,
    platform: 'unknown',
    isLoading: true,
  });

  useEffect(() => {
    // Initialize PWA features
    async function initPWA() {
      try {
        // Register service worker
        await registerServiceWorker();

        // Initialize install prompt
        initInstallPrompt();

        // Get installation status
        const status = getInstallationStatus();

        setPwaStatus(prev => ({
          ...prev,
          isInstalled: status.isInstalled,
          canInstall: status.canInstall,
          platform: status.platform,
          isOnline: navigator.onLine,
          isLoading: false,
        }));

        // Listen for network changes
        const cleanup = onNetworkChange(isOnline => {
          setPwaStatus(prev => ({ ...prev, isOnline }));

          if (isOnline) {
            showOnlineNotification();
          } else {
            showOfflineNotification();
          }
        });

        return cleanup;
      } catch (error) {
        console.error('[PWA] Initialization failed:', error);
        setPwaStatus(prev => ({ ...prev, isLoading: false }));
        return () => {}; // Return empty cleanup function
      }
    }

    initPWA();
  }, []);

  return (
    <>
      {children}
      <PWANotifications {...pwaStatus} />
    </>
  );
}

function PWANotifications({
  isOnline,
  isLoading,
}: Pick<PWAContextType, 'isOnline' | 'isLoading'>) {
  const [showOfflineToast, setShowOfflineToast] = useState(false);
  const [showOnlineToast, setShowOnlineToast] = useState(false);

  useEffect(() => {
    if (isLoading) return () => {}; // Return empty cleanup function

    if (!isOnline) {
      setShowOfflineToast(true);
      const timer = setTimeout(() => setShowOfflineToast(false), 5000);
      return () => clearTimeout(timer);
    } else if (showOfflineToast) {
      setShowOfflineToast(false);
      setShowOnlineToast(true);
      const timer = setTimeout(() => setShowOnlineToast(false), 3000);
      return () => clearTimeout(timer);
    }
    
    return () => {}; // Return empty cleanup function for other cases
  }, [isOnline, isLoading, showOfflineToast]);

  if (isLoading) return null;

  return (
    <>
      {/* Offline notification */}
      {showOfflineToast && (
        <div
          className="fixed top-4 left-4 right-4 bg-red-600 text-white p-3 rounded-lg shadow-lg z-50 max-w-md mx-auto flex items-center space-x-3"
          role="alert"
          aria-live="assertive"
        >
          <svg
            className="w-5 h-5 flex-shrink-0"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h2v2h-2v-2zm0-8h2v6h-2V9z" />
          </svg>
          <div>
            <div className="font-medium">You&apos;re offline</div>
            <div className="text-sm opacity-90">Some features may not work</div>
          </div>
        </div>
      )}

      {/* Back online notification */}
      {showOnlineToast && (
        <div
          className="fixed top-4 left-4 right-4 bg-green-600 text-white p-3 rounded-lg shadow-lg z-50 max-w-md mx-auto flex items-center space-x-3"
          role="alert"
          aria-live="polite"
        >
          <svg
            className="w-5 h-5 flex-shrink-0"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
          </svg>
          <div>
            <div className="font-medium">Back online!</div>
            <div className="text-sm opacity-90">
              All features are now available
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function showOfflineNotification() {
  console.log('[PWA] Connection lost - showing offline notification');
}

function showOnlineNotification() {
  console.log('[PWA] Connection restored - showing online notification');
}
