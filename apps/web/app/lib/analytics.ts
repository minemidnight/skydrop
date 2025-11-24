import posthog from 'posthog-js';

export function initAnalytics() {
  if (typeof window === 'undefined') return;
  
  const apiKey = import.meta.env.VITE_POSTHOG_KEY;
  const apiHost = import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com';
  
  if (!apiKey) {
    console.warn('PostHog API key not configured');
    return;
  }

  posthog.init(apiKey, {
    api_host: apiHost,
    person_profiles: 'identified_only',
    capture_pageview: true,
    capture_pageleave: true,
  });

  // Make available globally for tracking
  (window as any).posthog = posthog;
}

export { posthog };
