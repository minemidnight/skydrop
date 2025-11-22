import type { Meta, StoryObj } from '@storybook/react';
import { expect, fn, userEvent, within } from '@storybook/test';
import { useState } from 'react';

// Mock ReviewForm component for Storybook
function MockReviewForm({
  dropzoneName = 'Aurora Skydiving Center',
  onSubmit,
  isSubmitting = false,
  error = '',
}: {
  dropzoneName?: string;
  onSubmit?: (data: { rating: number; title: string; content: string }) => void;
  isSubmitting?: boolean;
  error?: string;
}) {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit?.({ rating, title, content });
  };

  return (
    <div className="max-w-lg p-6 border rounded-lg bg-card">
      <h3 className="text-lg font-semibold mb-4">Write a Review for {dropzoneName}</h3>

      {error && (
        <div className="mb-4 p-3 bg-destructive/10 text-destructive rounded-md text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">Rating</label>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                className="text-2xl focus:outline-none"
                aria-label={`Rate ${star} stars`}
              >
                <span
                  className={
                    star <= (hoveredRating || rating)
                      ? 'text-yellow-400'
                      : 'text-gray-300'
                  }
                >
                  ★
                </span>
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {rating > 0 ? `You selected ${rating} star${rating > 1 ? 's' : ''}` : 'Click to rate'}
          </p>
        </div>

        <div>
          <label htmlFor="review-title" className="block text-sm font-medium mb-2">
            Title
          </label>
          <input
            id="review-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Summarize your experience"
            className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            required
          />
        </div>

        <div>
          <label htmlFor="review-content" className="block text-sm font-medium mb-2">
            Your Review
          </label>
          <textarea
            id="review-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share your experience at this dropzone..."
            rows={5}
            className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            required
          />
          <p className="text-sm text-muted-foreground mt-1">
            {content.length}/500 characters
          </p>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || rating === 0}
          className="w-full py-2 px-4 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Review'}
        </button>
      </form>
    </div>
  );
}

const meta: Meta<typeof MockReviewForm> = {
  title: 'Components/ReviewForm',
  component: MockReviewForm,
  tags: ['autodocs'],
  args: {
    onSubmit: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/write a review/i)).toBeInTheDocument();
    await expect(canvas.getByLabelText(/title/i)).toBeInTheDocument();
    await expect(canvas.getByLabelText(/your review/i)).toBeInTheDocument();
  },
};

export const WithRatingSelected: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const fourthStar = canvas.getByRole('button', { name: /rate 4 stars/i });
    await userEvent.click(fourthStar);
    await expect(canvas.getByText(/you selected 4 stars/i)).toBeInTheDocument();
  },
};

export const FilledForm: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Select rating
    const fifthStar = canvas.getByRole('button', { name: /rate 5 stars/i });
    await userEvent.click(fifthStar);

    // Fill title
    const titleInput = canvas.getByLabelText(/title/i);
    await userEvent.type(titleInput, 'Amazing experience!');

    // Fill content
    const contentInput = canvas.getByLabelText(/your review/i);
    await userEvent.type(contentInput, 'The staff was incredibly welcoming and professional.');
  },
};

export const Submitting: Story = {
  args: {
    isSubmitting: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Submitting...')).toBeInTheDocument();
  },
};

export const WithError: Story = {
  args: {
    error: 'Failed to submit review. Please try again.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/failed to submit/i)).toBeInTheDocument();
  },
};

export const ValidationRequired: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const submitButton = canvas.getByRole('button', { name: /submit review/i });
    // Button should be disabled when no rating is selected
    await expect(submitButton).toBeDisabled();
  },
};

export const MobileView: Story = {
  parameters: {
    viewport: { defaultViewport: 'mobile' },
  },
};

export const CharacterCount: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const contentInput = canvas.getByLabelText(/your review/i);
    await userEvent.type(contentInput, 'Great dropzone!');
    await expect(canvas.getByText(/15\/500 characters/i)).toBeInTheDocument();
  },
};
