import { Card, CardContent, CardHeader, CardTitle } from '@skydrop/ui';
import { Heart, Calendar, Settings } from 'lucide-react';
import { useRouteLoaderData, Link } from 'react-router-dom';

interface Profile {
  savedDropzonesCount: number;
  jumpHistoryCount: number;
}

function StatCard({
  icon,
  label,
  value,
  linkTo,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  linkTo: string;
}) {
  return (
    <Card className="p-4 hover:bg-gray-50 transition-colors">
      <Link to={linkTo} className="flex items-center space-x-4">
        <div className="bg-gray-100 p-3 rounded-full">{icon}</div>
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-lg font-bold">{value}</p>
        </div>
      </Link>
    </Card>
  );
}

// This component will be rendered inside the ProfileLayout's <Outlet />
export default function ProfileIndexPage() {
  // useRouteLoaderData efficiently accesses data from a parent route's loader
  // without re-fetching. The ID is the path to the parent route file.
  const { profile } = useRouteLoaderData('routes/profile') as {
    profile: Profile;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Account Overview</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <StatCard
          icon={<Heart className="h-6 w-6 text-red-500" />}
          label="Saved Dropzones"
          value={profile.savedDropzonesCount}
          linkTo="/profile/saved"
        />
        <StatCard
          icon={<Calendar className="h-6 w-6 text-green-500" />}
          label="Jump History"
          value={profile.jumpHistoryCount}
          linkTo="/profile/history" // This route can be built out later
        />
        <StatCard
          icon={<Settings className="h-6 w-6 text-gray-500" />}
          label="Account Settings"
          value="Manage"
          linkTo="/profile/settings" // This route can be built out later
        />
      </CardContent>
    </Card>
  );
}
