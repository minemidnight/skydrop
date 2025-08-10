import Link from 'next/link';

export default function SubmitSuccessPage() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-8 text-center">
        <div className="mb-4">
          <svg
            className="w-16 h-16 text-green-600 dark:text-green-400 mx-auto"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>

        <h1 className="text-2xl font-bold text-green-800 dark:text-green-200 mb-4">
          Submission Received!
        </h1>

        <p className="text-green-700 dark:text-green-300 mb-6">
          Thank you for submitting dropzone information. Your submission has
          been received and is now queued for review by our moderation team.
        </p>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 mb-6 text-left">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-2">
            What happens next?
          </h2>
          <ul className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
            <li>
              • Our team will review your submission within 1-2 business days
            </li>
            <li>• We may contact you if we need additional information</li>
            <li>
              • Once approved, the dropzone will be added to the directory
            </li>
            <li>
              • You&apos;ll receive a confirmation email when it goes live
            </li>
          </ul>
        </div>

        <div className="space-x-4">
          <Link
            href="/"
            className="inline-block px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Browse Dropzones
          </Link>
          <Link
            href="/submit"
            className="inline-block px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Submit Another
          </Link>
        </div>
      </div>
    </div>
  );
}
