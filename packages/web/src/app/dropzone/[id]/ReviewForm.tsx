'use client';

import { useState } from 'react';
import OfflineFormHandler from '@/components/OfflineFormHandler';

interface ReviewFormProps {
  dropzoneId: string;
}

export default function ReviewForm({ dropzoneId }: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);

  const handleReviewSubmit = async (formData: FormData) => {
    // Add dropzoneId to form data
    formData.append('dropzoneId', dropzoneId);

    const response = await fetch('/api/reviews', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    // Reset rating after successful submission
    setRating(0);
    setHoveredRating(0);
  };

  return (
    <OfflineFormHandler
      formType="review"
      onSubmit={handleReviewSubmit}
      className="max-w-2xl"
    >
      {/* Hidden dropzone ID */}
      <input type="hidden" name="dropzoneId" value={dropzoneId} />

      {/* Rating Section */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Rating *
          </label>
          <div className="flex items-center space-x-1">
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                type="button"
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                onClick={() => setRating(star)}
                className="text-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 rounded transition-colors"
                aria-label={`Rate ${star} out of 5 stars`}
              >
                <span
                  className={
                    star <= (hoveredRating || rating)
                      ? 'text-yellow-400'
                      : 'text-gray-300 dark:text-gray-600'
                  }
                >
                  ★
                </span>
              </button>
            ))}
            <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">
              {rating ? `${rating}/5 stars` : 'Click to rate'}
            </span>
          </div>
          <input type="hidden" name="rating" value={rating} required />
          {rating === 0 && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">
              Please select a rating
            </p>
          )}
        </div>

        {/* Review Title */}
        <div>
          <label
            htmlFor="title"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Review Title
          </label>
          <input
            type="text"
            id="title"
            name="title"
            maxLength={100}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="Great experience!"
          />
        </div>

        {/* Review Content */}
        <div>
          <label
            htmlFor="content"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Your Review
          </label>
          <textarea
            id="content"
            name="content"
            rows={4}
            maxLength={1000}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="Share your experience with this dropzone..."
          ></textarea>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Optional: Tell others about your experience (max 1000 characters)
          </p>
        </div>

        {/* Anonymous Option */}
        <div className="flex items-center">
          <input
            id="anonymous"
            name="isAnonymous"
            type="checkbox"
            value="true"
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label
            htmlFor="anonymous"
            className="ml-2 block text-sm text-gray-700 dark:text-gray-300"
          >
            Post this review anonymously
          </label>
        </div>
      </div>
    </OfflineFormHandler>
  );
}
