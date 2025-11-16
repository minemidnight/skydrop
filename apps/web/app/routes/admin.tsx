import { cn, Card, CardContent, CardHeader, CardTitle } from '@skydrop/ui';
import {
  DollarSign,
  FileText,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Shield,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';

import { env } from '~/lib/env';

export interface AdminMonthlyRevenue {
  amountCents: number;
  currency: string;
  intervalStart: number;
  intervalEnd: number;
}

export interface AdminSubmissionSummary {
  id: string;
  payload: { name?: string };
  submitterEmail: string | null;
  createdAt: string;
}

export interface AdminReviewSummary {
  id: string;
  title: string | null;
  createdAt: string;
  user: { email: string | null } | null;
}

export interface AdminStatsResponse {
  totalUsers: number;
  activeDropzones: number;
  pendingSubmissions: number;
  pendingReviews: number;
  monthlyRevenue: AdminMonthlyRevenue | null;
  recentSubmissions: AdminSubmissionSummary[];
  recentReviews: AdminReviewSummary[];
}

const formatMonthlyRevenue = (monthlyRevenue: AdminMonthlyRevenue | null) => {
  if (!monthlyRevenue) return 'Not configured';

  const currencyCode = monthlyRevenue.currency.toUpperCase();
  const amount = monthlyRevenue.amountCents / 100;

  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currencyCode,
      currencyDisplay: 'narrowSymbol',
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currencyCode}`;
  }
};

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

function StatsGrid({ stats }: { stats: AdminStatsResponse }) {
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
    {
      icon: DollarSign,
      label: 'Monthly Revenue',
      value: formatMonthlyRevenue(stats.monthlyRevenue),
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


export default function AdminLayout() {
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAdminStats = async () => {
      setLoading(true);
      try {
        const apiUrl = env.VITE_API_URL;
        const response = await fetch(`${apiUrl}/api/admin/stats`, {
          credentials: 'include',
        });
        if (!response.ok) throw new Error('Failed to load admin data');
        const data = (await response.json()) as AdminStatsResponse;
        setStats(data);
      } catch (error) {
        console.error('Failed to load admin stats:', error);
      } finally {
        setLoading(false);
      }
    };

    loadAdminStats();
  }, []);

  if (loading || !stats) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <p className="text-center text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center mb-8">
        <Shield className="h-8 w-8 text-blue-600 mr-3" />
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
      </div>

      <StatsGrid stats={stats} />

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
