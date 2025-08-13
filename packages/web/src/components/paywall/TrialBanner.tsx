'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { X, Sparkles, Clock } from 'lucide-react';

interface TrialBannerProps {
  daysRemaining: number;
  onUpgrade: () => void;
  onDismiss?: () => void;
}

export function TrialBanner({
  daysRemaining,
  onUpgrade,
  onDismiss,
}: TrialBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const isDismissed = localStorage.getItem('trial_banner_dismissed');
    if (isDismissed === 'true') {
      setDismissed(true);
    }
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem('trial_banner_dismissed', 'true');
    onDismiss?.();
  };

  if (dismissed || daysRemaining <= 0) return null;

  const urgency = daysRemaining <= 3;

  return (
    <div
      className={`
      relative px-4 py-3 rounded-lg border
      ${urgency ? 'bg-amber-50 border-amber-200' : 'bg-blue-50 border-blue-200'}
    `}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div
            className={`
            p-2 rounded-full
            ${urgency ? 'bg-amber-100' : 'bg-blue-100'}
          `}
          >
            <Clock
              className={`h-5 w-5 ${urgency ? 'text-amber-600' : 'text-blue-600'}`}
            />
          </div>
          <div>
            <p className="font-medium text-gray-900">
              {daysRemaining === 1
                ? 'Your free trial ends tomorrow!'
                : `${daysRemaining} days left in your free trial`}
            </p>
            <p className="text-sm text-gray-600">
              Upgrade now to keep access to all premium features
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Button
            onClick={onUpgrade}
            size="sm"
            className={urgency ? 'bg-amber-600 hover:bg-amber-700' : ''}
          >
            <Sparkles className="h-4 w-4 mr-1" />
            Upgrade Now
          </Button>
          <button
            onClick={handleDismiss}
            className="p-1 rounded-md hover:bg-gray-100 transition-colors"
            aria-label="Dismiss banner"
          >
            <X className="h-4 w-4 text-gray-500" />
          </button>
        </div>
      </div>
    </div>
  );
}
