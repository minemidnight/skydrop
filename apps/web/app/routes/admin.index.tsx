import { Button, Card, CardContent, CardHeader, CardTitle } from '@skydrop/ui';
import { Inbox, MessageSquare } from 'lucide-react';
import { useRouteLoaderData, Link } from 'react-router-dom';

import type {
  AdminReviewSummary,
  AdminStatsResponse,
  AdminSubmissionSummary,
} from './admin';

function RecentSubmissions({
  submissions,
}: {
  submissions: AdminSubmissionSummary[];
}) {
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
            {submissions.map(sub => {
              const dropzoneName = sub.payload.name ?? 'Unnamed Submission';
              const submitterEmail = sub.submitterEmail ?? 'Unknown email';

              return (
                <li key={sub.id} className="flex items-center justify-between">
                  <div>
                  <p className="font-medium">{dropzoneName}</p>
                  <p className="text-sm text-gray-500">{submitterEmail}</p>
                  </div>
                  <p className="text-sm text-gray-500">
                    {new Date(sub.createdAt).toLocaleDateString()}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function PendingReviews({
  reviews,
}: {
  reviews: AdminReviewSummary[];
}) {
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
            {reviews.map(review => {
              const title = review.title ?? 'Untitled Review';
              const reviewerEmail = review.user?.email ?? 'Anonymous';

              return (
                <li key={review.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{title}</p>
                    <p className="text-sm text-gray-500">{reviewerEmail}</p>
                  </div>
                  <p className="text-sm text-gray-500">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminIndexPage() {
  // Access data loaded by the parent 'routes/admin.tsx' route using its ID.
  const { stats } = useRouteLoaderData('routes/admin') as {
    stats: AdminStatsResponse;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <RecentSubmissions submissions={stats.recentSubmissions} />
      <PendingReviews reviews={stats.recentReviews ?? []} />
    </div>
  );
}
