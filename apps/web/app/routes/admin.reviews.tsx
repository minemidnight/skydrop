import {
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToastStore,
} from '@skydrop/ui';
import { Check, Eye, Inbox, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  useFetcher,
  type ActionFunctionArgs,
} from 'react-router-dom';

import { env } from '~/lib/env';

interface Review {
  id: string;
  rating: number;
  title: string | null;
  content: string | null;
  createdAt: string;
  dropzone: { name: string };
  user: { email: string | null } | null;
}

interface ActionData {
  success?: boolean;
  error?: string;
  intent?: 'approve' | 'reject';
  reviewId?: string;
}

export async function action({
  request,
}: ActionFunctionArgs): Promise<Response> {
  const formData = await request.formData();
  const { reviewId, intent } = Object.fromEntries(formData);

  if (typeof reviewId !== 'string' || typeof intent !== 'string') {
    return Response.json({ error: 'Invalid request' }, { status: 400 });
  }

  const endpoint = `${env.VITE_API_URL}/api/admin/reviews/${reviewId}/${intent}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: request.headers.get('Cookie') ?? '',
    },
  });

  if (!response.ok) {
    const res = await response.json();
    return Response.json(
      {
        error: `Failed to ${intent} review: ${res.error ?? 'Unknown error'}`,
      },
      { status: response.status }
    );
  }

  return Response.json({ success: true, intent, reviewId });
}

function ReviewsTable({ reviews: initialReviews }: { reviews: Review[] }) {
  const [reviews, setReviews] = useState(initialReviews);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const fetcher = useFetcher<ActionData>();
  const toast = useToastStore(state => state.toast);

  useEffect(() => {
    if (fetcher.state === 'idle' && fetcher.data) {
      if (fetcher.data.success) {
        toast({
          title: `Review ${
            fetcher.data.intent === 'approve' ? 'Approved' : 'Rejected'
          }`,
          description: 'The review has been processed successfully.',
        });
        setReviews(prev => prev.filter(r => r.id !== fetcher.data?.reviewId));
      } else if (fetcher.data.error) {
        toast({
          variant: 'destructive',
          title: 'Action Failed',
          description: fetcher.data.error,
        });
      }
    }
  }, [fetcher.state, fetcher.data, toast]);

  if (reviews.length === 0) {
    return (
      <div className="text-center py-12">
        <Inbox className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-semibold text-gray-900">
          All caught up!
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          There are no pending reviews.
        </p>
      </div>
    );
  }

  const handleAction = (reviewId: string, intent: 'approve' | 'reject') => {
    fetcher.submit({ reviewId, intent }, { method: 'post' });
  };

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Dropzone</TableHead>
            <TableHead>User</TableHead>
            <TableHead>Rating</TableHead>
            <TableHead>Date</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reviews.map(review => (
            <TableRow key={review.id}>
              <TableCell className="font-medium">
                {review.dropzone.name}
              </TableCell>
              <TableCell>{review.user?.email ?? 'Anonymous'}</TableCell>
              <TableCell className="flex items-center">
                {review.rating}{' '}
                <Star className="h-4 w-4 ml-1 text-yellow-400 fill-current" />
              </TableCell>
              <TableCell>
                {new Date(review.createdAt).toLocaleDateString()}
              </TableCell>
              <TableCell className="text-right space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedReview(review)}
                >
                  <Eye className="h-4 w-4" />
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleAction(review.id, 'reject')}
                >
                  <X className="h-4 w-4" />
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => handleAction(review.id, 'approve')}
                >
                  <Check className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog
        open={!!selectedReview}
        onOpenChange={() => setSelectedReview(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Review for {selectedReview?.dropzone.name}
            </DialogTitle>
            <DialogDescription>
              By: {selectedReview?.user?.email ?? 'Anonymous'}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="flex items-center">
              <strong>Rating:</strong>
              <div className="flex items-center ml-2">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`h-5 w-5 ${
                      i < (selectedReview?.rating ?? 0)
                        ? 'text-yellow-400 fill-current'
                        : 'text-gray-300'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-semibold">Title</h4>
              <p>{selectedReview?.title ?? 'N/A'}</p>
            </div>
            <div>
              <h4 className="font-semibold">Content</h4>
              <p className="text-gray-700 bg-gray-50 p-3 rounded-md">
                {selectedReview?.content ?? 'N/A'}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadReviews = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${env.VITE_API_URL}/api/admin/reviews`, {
          credentials: 'include',
        });
        if (!response.ok) throw new Error('Failed to load reviews');
        const data = await response.json();
        setReviews(data);
      } catch (error) {
        console.error('Failed to load reviews:', error);
      } finally {
        setLoading(false);
      }
    };

    loadReviews();
  }, []);

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <h1 className="text-2xl font-bold mb-6">Pending Reviews</h1>
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 text-center text-gray-500">
              Loading reviews...
            </div>
          ) : (
            <ReviewsTable reviews={reviews} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
