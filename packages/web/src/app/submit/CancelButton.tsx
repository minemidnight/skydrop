'use client';

export default function CancelButton() {
  return (
    <button
      type="button"
      onClick={() => window.history.back()}
      className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      Cancel
    </button>
  );
}
