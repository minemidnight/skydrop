import { Inbox, MessageSquare } from 'lucide-react';
import { useRouteLoaderData, Link } from 'react-router-dom';

import { Button } from '~/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';

interface Submission {
  id: string;
  payload: {
    name: string;
  };
  submitterEmail: string;
  createdAt: string;
}

interface Review {
  id: string;
  title?: string;
  createdAt: string;
  user?: {
    email: string;
  };
}

interface AdminStats {
  recentSubmissions: Submission[];
  recentReviews: Review[];
}

function RecentSubmissions({ submissions }: { submissions: Submission[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Recent Submissions</CardTitle>
        <Button asChild variant="outline" size="sm">
          <Link to="/admin/submissions">View All</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {submissions.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Inbox className="mx-auto h-8 w-8 mb-2" />
            <p>No pending submissions.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {submissions.map((sub: Submission) => (
              <li key={sub.id} className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{sub.payload.name}</p>
                  <p className="text-sm text-gray-500">{sub.submitterEmail}</p>
                </div>
                <p className="text-sm text-gray-500">
                  {new Date(sub.createdAt).toLocaleDateString()}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function PendingReviews({ reviews }: { reviews: Review[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Pending Reviews</CardTitle>
        <Button asChild variant="outline" size="sm">
          <Link to="/admin/reviews">View All</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {reviews.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <MessageSquare className="mx-auto h-8 w-8 mb-2" />
            <p>No pending reviews.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {reviews.map((review: Review) => (
              <li key={review.id} className="flex items-center justify-between">
                <div>
                  <p className="font-medium">
                    {review.title ?? 'Untitled Review'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {review.user?.email ?? 'Anonymous'}
                  </p>
                </div>
                <p className="text-sm text-gray-500">
                  {new Date(review.createdAt).toLocaleDateString()}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminIndexPage() {
  // Access data loaded by the parent 'routes/admin.tsx' route using its ID.
  const { stats } = useRouteLoaderData('routes/admin') as {
    stats: AdminStats & {
      recentSubmissions: Submission[];
      recentReviews: Review[];
    };
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <RecentSubmissions submissions={stats.recentSubmissions} />
      <PendingReviews reviews={stats.recentReviews ?? []} />
    </div>
  );
}
