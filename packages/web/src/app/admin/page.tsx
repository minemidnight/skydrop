import { prisma } from '@/server/db';
import { UserRole } from '@prisma/client';
import { withAdminPage } from '@/lib/admin-middleware';
import Link from 'next/link';

// Force dynamic rendering for admin pages
export const dynamic = 'force-dynamic';

async function AdminDashboard(
  _props: Record<string, never>,
  {
    user,
  }: {
    user: NonNullable<
      Awaited<ReturnType<typeof import('@/lib/rbac').getCurrentUser>>
    >;
  }
) {
  const [
    dropzonesCount,
    usersCount,
    pendingReviews,
    pendingSubmissions,
    recentDropzones,
  ] = await Promise.all([
    prisma.dropzone.count(),
    prisma.user.count(),
    prisma.review.count({ where: { isApproved: false } }),
    prisma.dropzoneSubmission.count({ where: { status: 'PENDING' } }),
    prisma.dropzone.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 10,
      select: {
        id: true,
        name: true,
        country: true,
        city: true,
        updatedAt: true,
        _count: {
          select: { reviews: true },
        },
      },
    }),
  ]);

  const stats = [
    {
      label: 'Total Dropzones',
      value: dropzonesCount,
      href: '/admin/dropzones',
    },
    { label: 'Total Users', value: usersCount, href: '/admin/users' },
    { label: 'Pending Reviews', value: pendingReviews, href: '/admin/reviews' },
    {
      label: 'Pending Submissions',
      value: pendingSubmissions,
      href: '/admin/submissions',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Admin Dashboard
            </h1>
            <p className="mt-2 text-gray-600">
              Welcome back, {user.email}
              <span className="ml-2 inline-flex px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                {user.role}
              </span>
            </p>
          </div>
          <div className="flex space-x-4">
            <Link
              href="/admin/users"
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
            >
              Manage Users
            </Link>
            <Link
              href="/"
              className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
            >
              View Site
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded-lg shadow border p-6">
            <div className="flex items-center">
              <div className="flex-1">
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
                  {stat.label}
                </h3>
                <p className="mt-2 text-3xl font-bold text-gray-900">
                  {stat.value.toLocaleString()}
                </p>
                <div className="mt-4">
                  <Link
                    href={stat.href}
                    className="text-sm font-medium text-blue-600 hover:text-blue-500"
                  >
                    View all →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        <div className="bg-white rounded-lg shadow border p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Quick Actions
          </h3>
          <div className="space-y-3">
            <Link
              href="/admin/dropzones/new"
              className="flex items-center p-3 text-sm text-gray-700 rounded-md hover:bg-gray-50"
            >
              <span className="mr-3">📍</span>
              Add New Dropzone
            </Link>
            <Link
              href="/admin/reviews"
              className="flex items-center p-3 text-sm text-gray-700 rounded-md hover:bg-gray-50"
            >
              <span className="mr-3">⭐</span>
              Review Pending Reviews ({pendingReviews})
            </Link>
            <Link
              href="/admin/submissions"
              className="flex items-center p-3 text-sm text-gray-700 rounded-md hover:bg-gray-50"
            >
              <span className="mr-3">📝</span>
              Review Submissions ({pendingSubmissions})
            </Link>
            <Link
              href="/admin/audit-logs"
              className="flex items-center p-3 text-sm text-gray-700 rounded-md hover:bg-gray-50"
            >
              <span className="mr-3">📋</span>
              View Audit Logs
            </Link>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow border p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            System Status
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Database</span>
              <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                ● Online
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Cache</span>
              <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                ● Active
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">API Keys</span>
              <Link
                href="/admin/api-keys"
                className="text-xs text-blue-600 hover:text-blue-500"
              >
                Manage →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Dropzones */}
      <div className="bg-white rounded-lg shadow border">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Recent Dropzones
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left font-medium text-gray-500 uppercase tracking-wider">
                  Location
                </th>
                <th className="px-6 py-3 text-left font-medium text-gray-500 uppercase tracking-wider">
                  Reviews
                </th>
                <th className="px-6 py-3 text-left font-medium text-gray-500 uppercase tracking-wider">
                  Updated
                </th>
                <th className="px-6 py-3 text-left font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {recentDropzones.map(dropzone => (
                <tr key={dropzone.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">
                    {dropzone.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-700">
                    {dropzone.city ? `${dropzone.city}, ` : ''}
                    {dropzone.country}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-700">
                    {dropzone._count.reviews}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-700">
                    {new Date(dropzone.updatedAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Link
                      href={`/dropzone/${dropzone.id}`}
                      className="text-blue-600 hover:text-blue-900 text-sm"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-3 bg-gray-50 border-t">
          <Link
            href="/admin/dropzones"
            className="text-sm font-medium text-blue-600 hover:text-blue-500"
          >
            View all dropzones →
          </Link>
        </div>
      </div>
    </div>
  );
}

export default withAdminPage(AdminDashboard, UserRole.ADMIN);
