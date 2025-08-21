import { cn } from '@skydrop/ui';
import {
  FileText,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Shield,
  Users,
} from 'lucide-react';
import { Suspense } from 'react';
import {
  Await,
  defer,
  NavLink,
  Outlet,
  useLoaderData,
  type LoaderFunctionArgs,
} from 'react-router-dom';

import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import { env } from '~/lib/env';

interface AdminStats {
  totalUsers: number;
  activeDropzones: number;
  pendingSubmissions: number;
  pendingReviews: number;
}

async function loadAdminStats(request: Request) {
  const apiUrl = env.VITE_API_URL;
  const response = await fetch(`${apiUrl}/api/admin/stats`, {
    headers: { Cookie: request.headers.get('Cookie') ?? '' },
  });
  if (!response.ok) {
    throw new Response('Failed to load admin data.', {
      status: response.status,
    });
  }
  return response.json();
}

function AdminSidebar() {
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'group flex items-center px-3 py-2 text-sm font-medium rounded-md',
      isActive
        ? 'bg-gray-100 text-gray-900'
        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
    );

  return (
    <nav className="space-y-1">
      <NavLink to="/admin" end className={navLinkClass}>
        <LayoutDashboard className="mr-3 h-5 w-5" />
        Dashboard
      </NavLink>
      <NavLink to="/admin/submissions" className={navLinkClass}>
        <FileText className="mr-3 h-5 w-5" />
        Submissions
      </NavLink>
      <NavLink to="/admin/reviews" className={navLinkClass}>
        <MessageSquare className="mr-3 h-5 w-5" />
        Reviews
      </NavLink>
    </nav>
  );
}

function StatsGrid({ stats }: { stats: AdminStats }) {
  const statItems = [
    {
      icon: Users,
      label: 'Total Users',
      value: stats.totalUsers.toLocaleString(),
    },
    {
      icon: MapPin,
      label: 'Active Dropzones',
      value: stats.activeDropzones.toLocaleString(),
    },
    {
      icon: FileText,
      label: 'Pending Submissions',
      value: stats.pendingSubmissions.toLocaleString(),
    },
    {
      icon: MessageSquare,
      label: 'Pending Reviews',
      value: stats.pendingReviews.toLocaleString(),
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {statItems.map(stat => (
        <Card key={stat.label}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{stat.label}</CardTitle>
            <stat.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stat.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {[...Array(4)].map((_, i) => (
        <Card key={i} className="animate-pulse">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div className="h-4 bg-gray-200 rounded w-2/3" />
          </CardHeader>
          <CardContent>
            <div className="h-8 bg-gray-200 rounded w-1/2" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export async function loader({ request }: LoaderFunctionArgs) {
  return defer({ stats: loadAdminStats(request) });
}

export default function AdminLayout() {
  const data = useLoaderData() as Awaited<ReturnType<typeof loader>>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center mb-8">
        <Shield className="h-8 w-8 text-blue-600 mr-3" />
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
      </div>

      <Suspense fallback={<StatsSkeleton />}>
        <Await resolve={data.stats}>
          {stats => <StatsGrid stats={stats} />}
        </Await>
      </Suspense>

      <div className="lg:grid lg:grid-cols-12 lg:gap-x-5 mt-8">
        <aside className="py-6 px-2 sm:px-6 lg:py-0 lg:px-0 lg:col-span-3">
          <AdminSidebar />
        </aside>

        <div className="space-y-6 sm:px-6 lg:px-0 lg:col-span-9">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
