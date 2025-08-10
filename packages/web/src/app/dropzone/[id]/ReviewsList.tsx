interface Review {
  id: string;
  rating: number;
  title: string | null;
  content: string | null;
  isAnonymous: boolean;
  createdAt: Date;
  user: {
    email: string;
  } | null;
}

interface ReviewsListProps {
  reviews: Review[];
}

export default function ReviewsList({ reviews }: ReviewsListProps) {
  if (reviews.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500 dark:text-gray-400">
          No reviews yet. Be the first to review this dropzone!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {reviews.map(review => (
        <div
          key={review.id}
          className="border-b border-gray-200 dark:border-gray-700 pb-6 last:border-b-0 last:pb-0"
        >
          {/* Review Header */}
          <div className="flex items-start justify-between mb-3">
            <div>
              {/* Rating */}
              <div className="flex items-center gap-2 mb-1">
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <span
                      key={i}
                      className={
                        i < review.rating ? 'text-yellow-400' : 'text-gray-300'
                      }
                    >
                      ★
                    </span>
                  ))}
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {review.rating}/5
                </span>
              </div>

              {/* Title */}
              {review.title && (
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  {review.title}
                </h3>
              )}
            </div>

            {/* Date */}
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {new Date(review.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}
            </span>
          </div>

          {/* Review Content */}
          {review.content && (
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-3">
              {review.content}
            </p>
          )}

          {/* Reviewer Info */}
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {review.isAnonymous ? (
              <span>Anonymous review</span>
            ) : review.user?.email ? (
              <span>Review by {review.user.email.split('@')[0]}</span>
            ) : (
              <span>Anonymous review</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
