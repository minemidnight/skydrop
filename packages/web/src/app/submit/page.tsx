import { submitDropzone } from './actions';
import CancelButton from './CancelButton';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Building2, UserPlus, AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default async function SubmitPage({
  searchParams,
}: {
  searchParams?: Promise<{ type?: string }>;
}) {
  const resolvedSearchParams = (await searchParams) ?? {};
  const isClaim = resolvedSearchParams.type === 'claim';

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {!isClaim ? (
        // Choice between submit new or claim existing
        <div>
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Add Your Dropzone
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              Are you submitting a new dropzone or claiming an existing listing?
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <Link href="/submit?type=new">
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <UserPlus className="h-8 w-8 text-blue-600" />
                    <span className="text-xs text-gray-500">
                      For new listings
                    </span>
                  </div>
                  <CardTitle>Submit New Dropzone</CardTitle>
                  <CardDescription>
                    Add a dropzone that's not yet in our directory
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Add completely new dropzone</li>
                    <li>• Provide all information</li>
                    <li>• Reviewed within 48 hours</li>
                  </ul>
                </CardContent>
              </Link>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer border-blue-200">
              <Link href="/submit?type=claim">
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <Building2 className="h-8 w-8 text-blue-600" />
                    <Badge className="bg-blue-100 text-blue-700">
                      Recommended
                    </Badge>
                  </div>
                  <CardTitle>Claim Existing Listing</CardTitle>
                  <CardDescription>
                    Take ownership of your dropzone's listing
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Manage your information</li>
                    <li>• Access analytics dashboard</li>
                    <li>• Upgrade for premium features</li>
                  </ul>
                </CardContent>
              </Link>
            </Card>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex items-start">
              <AlertCircle className="h-5 w-5 text-amber-600 mr-2 mt-0.5" />
              <div className="text-sm text-amber-800">
                <p className="font-medium">Are you a dropzone owner?</p>
                <p>
                  Claim your listing to manage it directly and access our
                  business tools.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        // Claim existing dropzone form
        <div>
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Claim Your Dropzone
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              Take ownership of your dropzone listing to manage information and
              access analytics.
            </p>
          </div>

          <form action={submitDropzone} className="space-y-6">
            <input type="hidden" name="isClaim" value="true" />

            {/* Verification Information */}
            <Card>
              <CardHeader>
                <CardTitle>Verification Information</CardTitle>
                <CardDescription>
                  We'll verify your ownership before granting access
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label
                    htmlFor="dropzoneName"
                    className="block text-sm font-medium mb-1"
                  >
                    Dropzone Name *
                  </label>
                  <input
                    type="text"
                    id="dropzoneName"
                    name="dropzoneName"
                    required
                    className="w-full px-3 py-2 border rounded-md"
                    placeholder="Enter your dropzone name exactly as listed"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="ownerName"
                      className="block text-sm font-medium mb-1"
                    >
                      Your Name *
                    </label>
                    <input
                      type="text"
                      id="ownerName"
                      name="ownerName"
                      required
                      className="w-full px-3 py-2 border rounded-md"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ownerRole"
                      className="block text-sm font-medium mb-1"
                    >
                      Your Role *
                    </label>
                    <select
                      id="ownerRole"
                      name="ownerRole"
                      required
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      <option value="">Select your role</option>
                      <option value="owner">Owner</option>
                      <option value="manager">Manager</option>
                      <option value="marketing">Marketing Director</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="businessEmail"
                    className="block text-sm font-medium mb-1"
                  >
                    Business Email *
                  </label>
                  <input
                    type="email"
                    id="businessEmail"
                    name="businessEmail"
                    required
                    className="w-full px-3 py-2 border rounded-md"
                    placeholder="Use an email @yourdropzone.com"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    We'll send verification to this email address
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="businessPhone"
                    className="block text-sm font-medium mb-1"
                  >
                    Business Phone *
                  </label>
                  <input
                    type="tel"
                    id="businessPhone"
                    name="businessPhone"
                    required
                    className="w-full px-3 py-2 border rounded-md"
                  />
                </div>

                <div>
                  <label
                    htmlFor="verificationMessage"
                    className="block text-sm font-medium mb-1"
                  >
                    Additional Information
                  </label>
                  <textarea
                    id="verificationMessage"
                    name="verificationMessage"
                    rows={3}
                    className="w-full px-3 py-2 border rounded-md"
                    placeholder="Any additional information to help verify your ownership..."
                  />
                </div>
              </CardContent>
            </Card>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-medium text-blue-900 mb-2">
                What happens next?
              </h3>
              <ol className="text-sm text-blue-800 space-y-1">
                <li>1. We'll review your claim within 24-48 hours</li>
                <li>2. You'll receive a verification email</li>
                <li>3. Once verified, you'll get access to your dashboard</li>
                <li>4. Start managing your listing and viewing analytics</li>
              </ol>
            </div>

            <div className="flex justify-end space-x-4">
              <CancelButton />
              <Button type="submit">Submit Claim</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function Badge({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${className}`}
    >
      {children}
    </span>
  );
}
