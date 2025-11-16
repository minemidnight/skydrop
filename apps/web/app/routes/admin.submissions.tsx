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
import { Check, Eye, Inbox, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  useFetcher,
  type ActionFunctionArgs,
} from 'react-router-dom';

import { env } from '~/lib/env';

interface Submission {
  id: string;
  payload: {
    name: string;
    country: string;
    city?: string;
    website?: string;
  };
  submitterEmail: string | null;
  createdAt: string;
}

interface ActionData {
  success?: boolean;
  error?: string;
  intent?: 'approve' | 'reject';
  submissionId?: string;
}

export async function action({
  request,
}: ActionFunctionArgs): Promise<Response> {
  const formData = await request.formData();
  const { submissionId, intent, decisionNote } = Object.fromEntries(formData);

  if (typeof submissionId !== 'string' || typeof intent !== 'string') {
    return Response.json({ error: 'Invalid request' }, { status: 400 });
  }

  const endpoint = `${env.VITE_API_URL}/api/admin/submissions/${submissionId}/${intent}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: request.headers.get('Cookie') ?? '',
    },
    body: JSON.stringify({ decisionNote }),
  });

  if (!response.ok) {
    const res = await response.json();
    return Response.json(
      {
        error: `Failed to ${intent} submission: ${
          res.error ?? 'Unknown error'
        }`,
      },
      { status: response.status }
    );
  }

  return Response.json({ success: true, intent, submissionId });
}

function SubmissionsTable({
  submissions: initialSubmissions,
}: {
  submissions: Submission[];
}) {
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [selected, setSelected] = useState<Submission | null>(null);
  const fetcher = useFetcher<ActionData>();
  const toast = useToastStore(state => state.toast);

  useEffect(() => {
    if (fetcher.state === 'idle' && fetcher.data) {
      if (fetcher.data.success) {
        toast({
          title: `Submission ${
            fetcher.data.intent === 'approve' ? 'Approved' : 'Rejected'
          }`,
          description: 'The submission has been processed successfully.',
        });
        setSubmissions(prev =>
          prev.filter(s => s.id !== fetcher.data?.submissionId)
        );
      } else if (fetcher.data.error) {
        toast({
          variant: 'destructive',
          title: 'Action Failed',
          description: fetcher.data.error,
        });
      }
    }
  }, [fetcher.state, fetcher.data, toast]);

  if (submissions.length === 0) {
    return (
      <div className="text-center py-12">
        <Inbox className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-semibold text-gray-900">
          All caught up!
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          There are no pending submissions.
        </p>
      </div>
    );
  }

  const handleAction = (submissionId: string, intent: 'approve' | 'reject') => {
    fetcher.submit({ submissionId, intent }, { method: 'post' });
  };

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Dropzone Name</TableHead>
            <TableHead>Submitter</TableHead>
            <TableHead>Date</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {submissions.map(sub => (
            <TableRow key={sub.id}>
              <TableCell className="font-medium">{sub.payload.name}</TableCell>
              <TableCell>{sub.submitterEmail ?? 'N/A'}</TableCell>
              <TableCell>
                {new Date(sub.createdAt).toLocaleDateString()}
              </TableCell>
              <TableCell className="text-right space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelected(sub)}
                >
                  <Eye className="h-4 w-4" />
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleAction(sub.id, 'reject')}
                >
                  <X className="h-4 w-4" />
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => handleAction(sub.id, 'approve')}
                >
                  <Check className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Submission for {selected?.payload.name}</DialogTitle>
            <DialogDescription>
              Submitted by: {selected?.submitterEmail ?? 'N/A'}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <pre className="bg-gray-100 p-4 rounded-md text-sm overflow-x-auto">
              {JSON.stringify(selected?.payload, null, 2)}
            </pre>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function AdminSubmissionsPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSubmissions = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${env.VITE_API_URL}/api/admin/submissions`, {
          credentials: 'include',
        });
        if (!response.ok) throw new Error('Failed to load submissions');
        const data = await response.json();
        setSubmissions(data);
      } catch (error) {
        console.error('Failed to load submissions:', error);
      } finally {
        setLoading(false);
      }
    };

    loadSubmissions();
  }, []);

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <h1 className="text-2xl font-bold mb-6">Pending Submissions</h1>
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 text-center text-gray-500">
              Loading submissions...
            </div>
          ) : (
            <SubmissionsTable submissions={submissions} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
