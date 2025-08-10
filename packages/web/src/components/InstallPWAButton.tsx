'use client';

import { useState, useEffect } from 'react';
import { promptInstall, canInstall, isAppInstalled } from '@/lib/pwa';

interface InstallPWAButtonProps {
  className?: string;
  variant?: 'button' | 'banner' | 'menu';
  showText?: boolean;
}

export default function InstallPWAButton({
  className = '',
  variant = 'button',
  showText = true,
}: InstallPWAButtonProps) {
  const [installable, setInstallable] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    // Check initial state
    setInstallable(canInstall());
    setInstalled(isAppInstalled());

    // Listen for installability changes
    const handleBeforeInstallPrompt = () => {
      setInstallable(true);
    };

    const handleAppInstalled = () => {
      setInstalled(true);
      setInstallable(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installable || isInstalling) return;

    setIsInstalling(true);

    try {
      await promptInstall();
    } catch (error) {
      console.error('[InstallButton] Installation failed:', error);
    } finally {
      setIsInstalling(false);
    }
  };

  // Don't show button if not installable or already installed
  if (!installable || installed) {
    return null;
  }

  const buttonContent = (
    <>
      <svg
        className={`${showText ? 'w-4 h-4 mr-2' : 'w-5 h-5'} flex-shrink-0`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
        />
      </svg>
      {showText && (
        <span className={isInstalling ? 'opacity-70' : ''}>
          {isInstalling ? 'Installing...' : 'Install App'}
        </span>
      )}
    </>
  );

  if (variant === 'banner') {
    return (
      <div
        className={`bg-blue-50 border border-blue-200 rounded-lg p-4 ${className}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg
                className="w-6 h-6 text-blue-600"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 2L2 7v10c0 5.55 3.84 9.739 9 11 5.16-1.261 9-5.45 9-11V7l-10-5z" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">
                Install SkyDrop App
              </h3>
              <p className="text-sm text-blue-600">
                Get faster access and offline functionality
              </p>
            </div>
          </div>
          <button
            onClick={handleInstall}
            disabled={isInstalling}
            className={`inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors ${
              isInstalling ? 'opacity-70 cursor-not-allowed' : ''
            }`}
            aria-label="Install SkyDrop PWA application"
          >
            {buttonContent}
          </button>
        </div>
      </div>
    );
  }

  if (variant === 'menu') {
    return (
      <button
        onClick={handleInstall}
        disabled={isInstalling}
        className={`flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors ${
          isInstalling ? 'opacity-70 cursor-not-allowed' : ''
        } ${className}`}
        role="menuitem"
        aria-label="Install SkyDrop PWA application"
      >
        {buttonContent}
      </button>
    );
  }

  // Default button variant
  return (
    <button
      onClick={handleInstall}
      disabled={isInstalling}
      className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-70 disabled:cursor-not-allowed transition-colors ${className}`}
      aria-label="Install SkyDrop PWA application"
    >
      {buttonContent}
    </button>
  );
}
