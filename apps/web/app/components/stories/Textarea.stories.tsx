import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from '@storybook/test';
import { useState } from 'react';
import { Textarea } from '@skydrop/ui';
import { Label } from '@skydrop/ui';

const meta: Meta<typeof Textarea> = {
  title: 'UI/Textarea',
  component: Textarea,
  tags: ['autodocs'],
  argTypes: {
    disabled: { control: 'boolean' },
    placeholder: { control: 'text' },
    rows: { control: 'number' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    placeholder: 'Type your message here...',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const textarea = canvas.getByPlaceholderText('Type your message here...');
    await userEvent.type(textarea, 'Hello World');
    await expect(textarea).toHaveValue('Hello World');
  },
};

export const WithLabel: Story = {
  render: () => (
    <div className="grid w-full gap-1.5">
      <Label htmlFor="message">Your message</Label>
      <Textarea id="message" placeholder="Type your message here..." />
    </div>
  ),
};

export const WithText: Story = {
  render: () => (
    <div className="grid w-full gap-1.5">
      <Label htmlFor="bio">Bio</Label>
      <Textarea id="bio" placeholder="Tell us about yourself" />
      <p className="text-sm text-muted-foreground">
        Your bio will be displayed on your profile.
      </p>
    </div>
  ),
};

export const Disabled: Story = {
  args: {
    disabled: true,
    placeholder: 'Disabled textarea',
    value: 'Cannot edit this content',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const textarea = canvas.getByPlaceholderText('Disabled textarea');
    await expect(textarea).toBeDisabled();
  },
};

export const CustomRows: Story = {
  args: {
    rows: 10,
    placeholder: 'This textarea has 10 rows',
  },
};

export const CharacterCount: Story = {
  render: function CharacterCountTextarea() {
    const [value, setValue] = useState('');
    const maxLength = 500;

    return (
      <div className="grid w-full gap-1.5">
        <Label htmlFor="review">Your Review</Label>
        <Textarea
          id="review"
          placeholder="Write your review..."
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={maxLength}
        />
        <p className="text-sm text-muted-foreground text-right">
          {value.length}/{maxLength} characters
        </p>
      </div>
    );
  },
};

export const ValidationError: Story = {
  render: () => (
    <div className="grid w-full gap-1.5">
      <Label htmlFor="description" className="text-destructive">
        Description
      </Label>
      <Textarea
        id="description"
        placeholder="Enter description"
        className="border-destructive focus-visible:ring-destructive"
        aria-invalid="true"
        aria-describedby="description-error"
      />
      <p id="description-error" className="text-sm text-destructive">
        Description is required and must be at least 10 characters.
      </p>
    </div>
  ),
};

export const ReviewForm: Story = {
  render: function ReviewFormExample() {
    const [rating, setRating] = useState(0);
    const [review, setReview] = useState('');

    return (
      <div className="w-[400px] space-y-4 p-4 border rounded-lg">
        <h3 className="font-semibold">Write a Review</h3>

        <div className="space-y-2">
          <Label>Rating</Label>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className={`text-2xl ${
                  star <= rating ? 'text-yellow-400' : 'text-gray-300'
                }`}
              >
                ★
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="review-text">Your Review</Label>
          <Textarea
            id="review-text"
            placeholder="Share your experience..."
            value={review}
            onChange={(e) => setReview(e.target.value)}
            rows={5}
          />
          <p className="text-sm text-muted-foreground">
            {review.length > 0 ? `${review.length} characters` : 'Minimum 10 characters'}
          </p>
        </div>
      </div>
    );
  },
};

export const FocusInteraction: Story = {
  args: {
    placeholder: 'Click to focus',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const textarea = canvas.getByPlaceholderText('Click to focus');
    await userEvent.click(textarea);
    await expect(textarea).toHaveFocus();
  },
};
