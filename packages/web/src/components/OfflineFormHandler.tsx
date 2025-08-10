'use client';

import { useEffect, useState } from 'react';
import { storeOfflineSubmission, isOnline, onNetworkChange } from '@/lib/pwa';

interface OfflineFormHandlerProps {
  children: React.ReactNode;
  formType: 'dropzone' | 'review';
  onSubmit?: (data: FormData) => Promise<void>;
  className?: string;
}

export default function OfflineFormHandler({
  children,
  formType,
  onSubmit,
  className = '',
}: OfflineFormHandlerProps) {
  const [isOffline, setIsOffline] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showOfflineMessage, setShowOfflineMessage] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<
    'idle' | 'success' | 'error'
  >('idle');

  useEffect(() => {
    // Initial network status
    setIsOffline(!isOnline());

    // Listen for network changes
    const cleanup = onNetworkChange(online => {
      setIsOffline(!online);
      if (!online) {
        setShowOfflineMessage(true);
        setTimeout(() => setShowOfflineMessage(false), 5000);
      }
    });

    return cleanup;
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus('idle');

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      if (isOnline()) {
        // Online submission
        if (onSubmit) {
          await onSubmit(formData);
        } else {
          // Default API submission
          const endpoint =
            formType === 'dropzone' ? '/api/submit' : '/api/reviews';
          const response = await fetch(endpoint, {
            method: 'POST',
            body: formData,
          });

          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        }

        setSubmitStatus('success');
        form.reset();
      } else {
        // Offline submission - store for later sync
        const data: Record<string, unknown> = {};
        formData.forEach((value, key) => {
          if (value instanceof File) {
            // Handle file uploads in offline mode
            data[key] = {
              name: value.name,
              size: value.size,
              type: value.type,
              lastModified: value.lastModified,
            };
          } else {
            data[key] = value;
          }
        });

        await storeOfflineSubmission(formType, data);
        setSubmitStatus('success');
        form.reset();
      }
    } catch (error) {
      console.error(`[OfflineForm] ${formType} submission failed:`, error);

      if (!isOnline()) {
        // If offline, try to store for later sync
        try {
          const data: Record<string, unknown> = {};
          formData.forEach((value, key) => {
            if (!(value instanceof File)) {
              data[key] = value;
            }
          });

          await storeOfflineSubmission(formType, data);
          setSubmitStatus('success');
          form.reset();
        } catch (storeError) {
          console.error(
            '[OfflineForm] Failed to store offline submission:',
            storeError
          );
          setSubmitStatus('error');
        }
      } else {
        setSubmitStatus('error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={className}>
      {/* Offline Status Banner */}
      {showOfflineMessage && (
        <div
          className="mb-4 p-3 bg-orange-100 border border-orange-400 text-orange-700 rounded-lg flex items-center space-x-2"
          role="alert"
        >
          <svg
            className="w-5 h-5 flex-shrink-0"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h2v2h-2v-2zm0-8h2v6h-2V9z" />
          </svg>
          <span>
            You&apos;re offline.{' '}
            {formType === 'dropzone' ? 'Dropzone' : 'Review'} submissions will
            be saved and synced when you&apos;re back online.
          </span>
        </div>
      )}

      {/* Success Message */}
      {submitStatus === 'success' && (
        <div
          className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded-lg flex items-center space-x-2"
          role="alert"
        >
          <svg
            className="w-5 h-5 flex-shrink-0"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
          </svg>
          <span>
            {isOffline
              ? `${formType === 'dropzone' ? 'Dropzone' : 'Review'} saved offline. It will be submitted when you&apos;re back online.`
              : `${formType === 'dropzone' ? 'Dropzone' : 'Review'} submitted successfully!`}
          </span>
        </div>
      )}

      {/* Error Message */}
      {submitStatus === 'error' && (
        <div
          className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg flex items-center space-x-2"
          role="alert"
        >
          <svg
            className="w-5 h-5 flex-shrink-0"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h2v2h-2v-2zm0-8h2v6h-2V9z" />
          </svg>
          <span>
            Failed to submit {formType === 'dropzone' ? 'dropzone' : 'review'}.
            Please try again.
          </span>
        </div>
      )}

      {/* Network Status Indicator */}
      <div className="flex items-center justify-between mb-4 text-sm">
        <div className="flex items-center space-x-2">
          <div
            className={`w-2 h-2 rounded-full ${isOffline ? 'bg-red-400' : 'bg-green-400'}`}
          ></div>
          <span className="text-gray-600">
            {isOffline ? 'Offline mode' : 'Connected'}
          </span>
        </div>
        {isOffline && (
          <span className="text-gray-500">
            Forms will sync when connection is restored
          </span>
        )}
      </div>

      {/* Form Container */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {children}

        {/* Submit Button with Loading State */}
        <div className="flex justify-end space-x-4 pt-6">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className={`px-6 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              isSubmitting
                ? 'bg-blue-400 text-white cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isSubmitting ? (
              <span className="flex items-center space-x-2">
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                <span>{isOffline ? 'Saving...' : 'Submitting...'}</span>
              </span>
            ) : isOffline ? (
              'Save Offline'
            ) : (
              'Submit for Review'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
