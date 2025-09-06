import { Button, Label, Textarea, Input, Switch, useToastStore } from '@skydrop/ui';
import { Send } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useFetcher } from 'react-router-dom';

interface ActionData {
  success?: boolean;
  error?: string;
}

export function ReviewForm({ dropzoneId }: { dropzoneId: string }) {
  const fetcher = useFetcher<ActionData>();
  const formRef = useRef<HTMLFormElement>(null);
  const toast = useToastStore(state => state.toast);
  const isSubmitting = fetcher.state === 'submitting';
  const hasSubmitted = useRef(false);

  useEffect(() => {
    if (fetcher.state === 'idle' && fetcher.data && hasSubmitted.current) {
      if (fetcher.data.success) {
        toast({
          title: 'Review Submitted!',
          description:
            'Thank you for your feedback. It will be visible after moderation.',
        });
        formRef.current?.reset();
      } else if (fetcher.data.error) {
        toast({
          variant: 'destructive',
          title: 'Submission Failed',
          description: fetcher.data.error,
        });
      }
      hasSubmitted.current = false; // Reset after handling
    }
  }, [fetcher.state, fetcher.data, toast]);

  return (
    <fetcher.Form
      ref={formRef}
      method="post"
      action="/action/create-review"
      className="space-y-4 border-b border-gray-200 pb-6"
      onSubmit={() => (hasSubmitted.current = true)}
    >
      <h3 className="text-lg font-semibold">Leave a Review</h3>
      <input type="hidden" name="dropzoneId" value={dropzoneId} />

      <div>
        <Label htmlFor="rating">Rating</Label>
        <Input
          id="rating"
          name="rating"
          type="number"
          min="1"
          max="5"
          required
          className="w-24"
        />
      </div>

      <div>
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          name="title"
          type="text"
          placeholder="A short summary..."
        />
      </div>

      <div>
        <Label htmlFor="content">Your Review</Label>
        <Textarea
          id="content"
          name="content"
          rows={4}
          placeholder="Share your experience..."
        />
      </div>

      <div className="flex items-center space-x-2">
        <Switch id="isAnonymous" name="isAnonymous" />
        <Label htmlFor="isAnonymous">Submit anonymously</Label>
      </div>

      <Button type="submit" disabled={isSubmitting}>
        <Send className="h-4 w-4 mr-2" />
        {isSubmitting ? 'Submitting...' : 'Submit Review'}
      </Button>
    </fetcher.Form>
  );
}
