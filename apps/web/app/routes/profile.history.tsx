import { Card, CardContent, CardHeader, CardTitle } from '@skydrop/ui';
import { Calendar } from 'lucide-react';

export default function ProfileHistoryPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Jump History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-center py-12 text-gray-500">
          <Calendar className="mx-auto h-12 w-12 mb-4" />
          <h3 className="text-lg font-semibold">Coming Soon</h3>
          <p className="mt-2">
            The ability to log your jumps and track your progress is on the way!
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
