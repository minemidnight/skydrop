import { UserRole } from '@prisma/client';
import { withAdminPage } from '@/lib/admin-middleware';
import { prisma } from '@/server/db';
import Link from 'next/link';

// Force dynamic rendering for admin pages
export const dynamic = 'force-dynamic';

async function UsersManagementPage(
  _props: Record<string, never>,
  {
    user: currentUser,
  }: {
    user: NonNullable<
      Awaited<ReturnType<typeof import('@/lib/rbac').getCurrentUser>>
    >;
  }
) {
  // Get users with filtering based on current user's role
  const whereClause: { role?: { not: UserRole } } = {};

  // Only super admins can see other super admins
  if (currentUser.role !== UserRole.SUPER_ADMIN) {
    whereClause.role = { not: UserRole.SUPER_ADMIN };
  }

  const users = await prisma.user.findMany({
    where: whereClause,
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      lastLogin: true,
      createdAt: true,
      _count: {
        select: {
          reviews: true,
          saved: true,
          sessions: true,
        },
      },
    },
    orderBy: [{ role: 'desc' }, { createdAt: 'desc' }],
  });

  const roleStats = users.reduce(
    (acc, user) => {
      acc[user.role] = (acc[user.role] || 0) + 1;
      return acc;
    },
    {} as Record<UserRole, number>
  );

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case UserRole.SUPER_ADMIN:
        return 'bg-red-100 text-red-800';
      case UserRole.ADMIN:
        return 'bg-purple-100 text-purple-800';
      case UserRole.MODERATOR:
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusBadgeColor = (isActive: boolean) => {
    return isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
  };

  return (
    <div className="mx-auto max-w-7xl p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              User Management
            </h1>
            <p className="mt-2 text-gray-600">
              Manage user accounts and permissions
            </p>
          </div>
          <div className="flex space-x-4">
            {currentUser.role === UserRole.SUPER_ADMIN && (
              <button
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                id="create-user-btn"
              >
                Create User
              </button>
            )}
            <Link
              href="/admin"
              className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
        {Object.entries(roleStats).map(([role, count]) => (
          <div key={role} className="bg-white rounded-lg shadow border p-6">
            <div className="text-sm font-medium text-gray-500 uppercase tracking-wide">
              {role.replace('_', ' ')}
            </div>
            <div className="mt-2 text-3xl font-bold text-gray-900">{count}</div>
          </div>
        ))}
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow border">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900">All Users</h3>
            <div className="flex items-center space-x-4">
              <select className="border border-gray-300 rounded-md px-3 py-2 text-sm">
                <option value="">All Roles</option>
                <option value="USER">User</option>
                <option value="MODERATOR">Moderator</option>
                <option value="ADMIN">Admin</option>
                {currentUser.role === UserRole.SUPER_ADMIN && (
                  <option value="SUPER_ADMIN">Super Admin</option>
                )}
              </select>
              <select className="border border-gray-300 rounded-md px-3 py-2 text-sm">
                <option value="">All Status</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-3 text-left font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left font-medium text-gray-500 uppercase tracking-wider">
                  Activity
                </th>
                <th className="px-6 py-3 text-left font-medium text-gray-500 uppercase tracking-wider">
                  Last Login
                </th>
                <th className="px-6 py-3 text-left font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.map(user => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <div className="text-sm font-medium text-gray-900">
                        {user.email}
                      </div>
                      <div className="text-xs text-gray-500">
                        ID: {user.id.slice(0, 8)}...
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getRoleBadgeColor(user.role)}`}
                    >
                      {user.role.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeColor(user.isActive)}`}
                    >
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    <div className="text-xs space-y-1">
                      <div>Reviews: {user._count.reviews}</div>
                      <div>Saved: {user._count.saved}</div>
                      <div>Sessions: {user._count.sessions}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {user.lastLogin ? (
                      <div className="text-xs">
                        <div>
                          {new Date(user.lastLogin).toLocaleDateString()}
                        </div>
                        <div className="text-gray-500">
                          {new Date(user.lastLogin).toLocaleTimeString()}
                        </div>
                      </div>
                    ) : (
                      <span className="text-gray-400">Never</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                    <Link
                      href={`/admin/users/${user.id}`}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      View
                    </Link>
                    {user.id !== currentUser.id && (
                      <>
                        <span className="text-gray-300">|</span>
                        <button
                          className="text-orange-600 hover:text-orange-900"
                          data-user-id={user.id}
                          data-action="edit"
                        >
                          Edit
                        </button>
                        <span className="text-gray-300">|</span>
                        <button
                          className="text-red-600 hover:text-red-900"
                          data-user-id={user.id}
                          data-action={
                            user.isActive ? 'deactivate' : 'activate'
                          }
                        >
                          {user.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {users.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 text-lg mb-2">👥</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No users found
            </h3>
            <p className="text-gray-500">
              There are no users matching your criteria.
            </p>
          </div>
        )}
      </div>

      {/* Interactive Elements Note */}
      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="text-sm font-medium text-blue-900 mb-2">
          Admin Actions
        </h4>
        <p className="text-sm text-blue-800">
          Interactive user management features (create, edit,
          activate/deactivate) would be implemented with client-side JavaScript
          and API calls to the admin endpoints.
        </p>
      </div>
    </div>
  );
}

export default withAdminPage(UsersManagementPage, UserRole.ADMIN);
