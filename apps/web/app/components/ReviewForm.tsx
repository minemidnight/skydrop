import { Button, Label, Textarea, Input, Switch, useToastStore } from '@skydrop/ui';
import { Loader2, Send } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFetcher } from 'react-router-dom';

type ReviewFieldErrorMap = Partial<
  Record<'dropzoneId' | 'rating' | 'title' | 'content' | 'isAnonymous', string[]>
>;

interface ActionData {
  success?: boolean;
  error?: string;
  fieldErrors?: ReviewFieldErrorMap;
}

export function ReviewForm({ dropzoneId }: { dropzoneId: string }) {
  const fetcher = useFetcher<ActionData>();
  const formRef = useRef<HTMLFormElement>(null);
  const toast = useToastStore(state => state.toast);
  const isSubmitting = fetcher.state === 'submitting';
  const hasSubmitted = useRef(false);
  const [optimisticMessage, setOptimisticMessage] = useState<string | null>(null);

  const fieldErrors = useMemo<ReviewFieldErrorMap>(() => {
    if (!fetcher.data?.fieldErrors) {
      return {};
    }

    return fetcher.data.fieldErrors;
  }, [fetcher.data?.fieldErrors]);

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

  useEffect(() => {
    if (isSubmitting) {
      setOptimisticMessage('Sending your review for moderation...');
    } else {
      setOptimisticMessage(null);
    }
  }, [isSubmitting]);

  const ratingErrorIds = fieldErrors.rating?.map((_, index) => `rating-error-${index}`);
  const ratingDescribedBy = ratingErrorIds?.join(' ');
  const titleErrorIds = fieldErrors.title?.map((_, index) => `title-error-${index}`);
  const titleDescribedBy = titleErrorIds?.join(' ');
  const contentErrorIds = fieldErrors.content?.map(
    (_, index) => `content-error-${index}`
  );
  const contentDescribedBy = contentErrorIds?.join(' ');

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

      {fetcher.state === 'idle' && fetcher.data?.error && !fetcher.data.success && (
        <p className="text-sm text-destructive" role="alert">
          {fetcher.data.error}
        </p>
      )}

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
          aria-invalid={fieldErrors.rating?.length ? 'true' : undefined}
          aria-describedby={ratingDescribedBy}
        />
        {fieldErrors.rating?.map((error, index) => (
          <p
            key={`${error}-${index}`}
            id={ratingErrorIds?.[index]}
            className="mt-1 text-sm text-destructive"
          >
            {error}
          </p>
        ))}
      </div>

      <div>
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          name="title"
          type="text"
          placeholder="A short summary..."
          aria-invalid={fieldErrors.title?.length ? 'true' : undefined}
          aria-describedby={titleDescribedBy}
        />
        {fieldErrors.title?.map((error, index) => (
          <p
            key={`${error}-${index}`}
            id={titleErrorIds?.[index]}
            className="mt-1 text-sm text-destructive"
          >
            {error}
          </p>
        ))}
      </div>

      <div>
        <Label htmlFor="content">Your Review</Label>
        <Textarea
          id="content"
          name="content"
          rows={4}
          placeholder="Share your experience..."
          aria-invalid={fieldErrors.content?.length ? 'true' : undefined}
          aria-describedby={contentDescribedBy}
        />
        {fieldErrors.content?.map((error, index) => (
          <p
            key={`${error}-${index}`}
            id={contentErrorIds?.[index]}
            className="mt-1 text-sm text-destructive"
          >
            {error}
          </p>
        ))}
      </div>

      <div className="flex items-center space-x-2">
        <Switch id="isAnonymous" name="isAnonymous" />
        <Label htmlFor="isAnonymous">Submit anonymously</Label>
      </div>

      <Button type="submit" disabled={isSubmitting}>
        <Send className="h-4 w-4 mr-2" />
        {isSubmitting ? 'Submitting...' : 'Submit Review'}
      </Button>
      {optimisticMessage && (
        <p className="flex items-center text-sm text-muted-foreground" role="status">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
          {optimisticMessage}
        </p>
      )}
    </fetcher.Form>
  );
}
