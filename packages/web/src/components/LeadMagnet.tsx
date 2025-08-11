import React, { useState, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Download, CheckCircle } from 'lucide-react';

interface LeadMagnetProps {
  title: string;
  description: string;
  downloadUrl: string;
  buttonText?: string;
  className?: string;
}

export function LeadMagnet({
  title,
  description,
  downloadUrl,
  buttonText = 'Get Free Guide',
  className = '',
}: LeadMagnetProps) {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Add to email list
      const response = await fetch('/api/email/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          source: 'lead-magnet',
          magnet: title,
        }),
      });

      if (response.ok) {
        // Trigger download
        window.open(downloadUrl, '_blank');
        setIsSubmitted(true);
      } else {
        throw new Error('Failed to subscribe');
      }
    } catch (error) {
      console.error('Error subscribing:', error);
      // Still allow download even if email signup fails
      window.open(downloadUrl, '_blank');
      setIsSubmitted(true);
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <Card className={`border-green-200 bg-green-50 ${className}`}>
        <CardContent className="p-6 text-center">
          <CheckCircle className="mx-auto mb-4 h-12 w-12 text-green-600" />
          <h3 className="text-lg font-bold text-green-800 mb-2">
            Check your email!
          </h3>
          <p className="text-green-600">
            Your download link is on the way. We've also added you to our
            newsletter for the latest skydiving insights.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={`border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 ${className}`}
    >
      <CardHeader className="text-center">
        <Download className="mx-auto mb-4 h-12 w-12 text-blue-600" />
        <CardTitle className="text-xl font-bold text-gray-900">
          {title}
        </CardTitle>
        <CardDescription className="text-gray-600">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
          <Button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3"
            disabled={isLoading}
          >
            {isLoading ? 'Processing...' : buttonText}
          </Button>
          <p className="text-xs text-center text-gray-500">
            Free download • No spam • Unsubscribe anytime
          </p>
        </form>
      </CardContent>
    </Card>
  );
}

// Pre-configured lead magnets
export const DigitalNomadGuide = () => (
  <LeadMagnet
    title="Digital Nomad Skydiving Guide"
    description="Complete 20-page guide covering the best dropzones for digital nomads, visa requirements, cost of living, and internet connectivity."
    downloadUrl="/downloads/digital-nomad-skydiving-guide.pdf"
    buttonText="Get Free Guide"
  />
);

export const PricingCalculator = () => (
  <LeadMagnet
    title="Skydiving Cost Calculator"
    description="Interactive tool to calculate the total cost of your skydiving trip including training, jumps, accommodation, and travel."
    downloadUrl="/tools/pricing-calculator"
    buttonText="Access Calculator"
  />
);

export const BoogieCalendar = () => (
  <LeadMagnet
    title="2025 Boogie Calendar"
    description="Downloadable calendar with all major skydiving events, boogies, and competitions worldwide for 2025."
    downloadUrl="/downloads/2025-boogie-calendar.pdf"
    buttonText="Download Calendar"
  />
);
