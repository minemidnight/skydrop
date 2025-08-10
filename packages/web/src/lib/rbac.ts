/**
 * Role-Based Access Control (RBAC) utilities
 * Handles permissions, role checking, and audit logging
 */

import React from 'react';
import { UserRole, AuditAction } from '@prisma/client';
import { prisma } from '@/server/db';
import { cookies, headers } from 'next/headers';

// Permission definitions for each role
export const PERMISSIONS: Record<string, UserRole[]> = {
  // User permissions
  SAVE_DROPZONES: [
    UserRole.USER,
    UserRole.MODERATOR,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
  ],
  WRITE_REVIEWS: [
    UserRole.USER,
    UserRole.MODERATOR,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
  ],

  // Moderator permissions
  MODERATE_REVIEWS: [UserRole.MODERATOR, UserRole.ADMIN, UserRole.SUPER_ADMIN],
  MODERATE_SUBMISSIONS: [
    UserRole.MODERATOR,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
  ],
  VIEW_USER_PROFILES: [
    UserRole.MODERATOR,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
  ],

  // Admin permissions
  MANAGE_DROPZONES: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
  MANAGE_API_KEYS: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
  VIEW_ANALYTICS: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
  MANAGE_SYSTEM_SETTINGS: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
  VIEW_AUDIT_LOGS: [UserRole.ADMIN, UserRole.SUPER_ADMIN],

  // Super Admin permissions
  MANAGE_USERS: [UserRole.SUPER_ADMIN],
  MANAGE_ROLES: [UserRole.SUPER_ADMIN],
  SYSTEM_ADMINISTRATION: [UserRole.SUPER_ADMIN],
};

export type Permission = keyof typeof PERMISSIONS;

/**
 * User context with role and permissions
 */
export interface UserContext {
  id: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  permissions: Permission[];
}

/**
 * Get current user from session
 */
export async function getCurrentUser(): Promise<UserContext | null> {
  try {
    const jar = await cookies();
    const loginCookie = jar.get('skydrop_login');

    if (!loginCookie?.value) {
      return null;
    }

    // Get session from cookie or session storage
    const sessionId = jar.get('skydrop_session')?.value;
    if (!sessionId) {
      return null;
    }

    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { user: true },
    });

    if (!session?.user) {
      return null;
    }

    const user = session.user;

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      permissions: getPermissionsForRole(user.role),
    };
  } catch (error) {
    console.error('[RBAC] Failed to get current user:', error);
    return null;
  }
}

/**
 * Get all permissions for a given role
 */
export function getPermissionsForRole(role: UserRole): Permission[] {
  return Object.keys(PERMISSIONS).filter(permission => {
    const permissionKey = permission as Permission;
    const allowedRoles = PERMISSIONS[permissionKey];
    return allowedRoles?.includes(role) ?? false;
  }) as Permission[];
}

/**
 * Check if a role has a specific permission
 */
export function hasPermission(role: UserRole, permission: Permission): boolean {
  return PERMISSIONS[permission]?.includes(role) ?? false;
}

/**
 * Check if current user has permission
 */
export async function userHasPermission(
  permission: Permission
): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user || !user.isActive) {
    return false;
  }

  return hasPermission(user.role, permission);
}

/**
 * Require specific permission (throws if not authorized)
 */
export async function requirePermission(
  permission: Permission
): Promise<UserContext> {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error('Authentication required');
  }

  if (!user.isActive) {
    throw new Error('User account is deactivated');
  }

  if (!hasPermission(user.role, permission)) {
    throw new Error(`Insufficient permissions. Required: ${permission}`);
  }

  return user;
}

/**
 * Require specific role (throws if not authorized)
 */
export async function requireRole(
  requiredRole: UserRole
): Promise<UserContext> {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error('Authentication required');
  }

  if (!user.isActive) {
    throw new Error('User account is deactivated');
  }

  // Check role hierarchy: SUPER_ADMIN > ADMIN > MODERATOR > USER
  const roleHierarchy = {
    [UserRole.USER]: 0,
    [UserRole.MODERATOR]: 1,
    [UserRole.ADMIN]: 2,
    [UserRole.SUPER_ADMIN]: 3,
  };

  if (roleHierarchy[user.role] < roleHierarchy[requiredRole]) {
    throw new Error(
      `Insufficient role. Required: ${requiredRole}, Current: ${user.role}`
    );
  }

  return user;
}

/**
 * Check if user can manage another user (based on role hierarchy)
 */
export function canManageUser(
  managerRole: UserRole,
  targetRole: UserRole
): boolean {
  const roleHierarchy = {
    [UserRole.USER]: 0,
    [UserRole.MODERATOR]: 1,
    [UserRole.ADMIN]: 2,
    [UserRole.SUPER_ADMIN]: 3,
  };

  return roleHierarchy[managerRole] > roleHierarchy[targetRole];
}

/**
 * Audit logging utilities
 */
export async function logAuditEvent(
  action: AuditAction,
  resourceType: string,
  resourceId?: string,
  details?: Record<string, unknown>,
  userId?: string
): Promise<void> {
  try {
    // Get user context if not provided
    let auditUserId = userId;
    if (!auditUserId) {
      const user = await getCurrentUser();
      auditUserId = user?.id;
    }

    // Get request metadata
    const headersList = await headers();
    const metadata = {
      userAgent: headersList.get('user-agent'),
      ip: headersList.get('x-forwarded-for') || headersList.get('x-real-ip'),
      referer: headersList.get('referer'),
      timestamp: new Date().toISOString(),
    };

    await prisma.auditLog.create({
      data: {
        userId: auditUserId,
        action,
        resourceType,
        resourceId,
        details: JSON.parse(JSON.stringify(details || {})),
        metadata: JSON.parse(JSON.stringify(metadata || {})),
        success: true,
      },
    });
  } catch (error) {
    console.error('[RBAC] Failed to log audit event:', error);
    // Don't throw - audit logging failure shouldn't break the main operation
  }
}

/**
 * Log failed audit event
 */
export async function logFailedAuditEvent(
  action: AuditAction,
  resourceType: string,
  errorMessage: string,
  resourceId?: string,
  details?: Record<string, unknown>,
  userId?: string
): Promise<void> {
  try {
    let auditUserId = userId;
    if (!auditUserId) {
      const user = await getCurrentUser();
      auditUserId = user?.id;
    }

    const headersList = await headers();
    const metadata = {
      userAgent: headersList.get('user-agent'),
      ip: headersList.get('x-forwarded-for') || headersList.get('x-real-ip'),
      referer: headersList.get('referer'),
      timestamp: new Date().toISOString(),
    };

    await prisma.auditLog.create({
      data: {
        userId: auditUserId,
        action,
        resourceType,
        resourceId,
        details: JSON.parse(JSON.stringify(details || {})),
        metadata: JSON.parse(JSON.stringify(metadata || {})),
        success: false,
        errorMessage,
      },
    });
  } catch (error) {
    console.error('[RBAC] Failed to log failed audit event:', error);
  }
}

/**
 * Middleware wrapper for RBAC protection
 */
export function withRBAC(
  handler: (req: Request) => Promise<Response>,
  requiredPermission: Permission
) {
  return async function (req: Request): Promise<Response> {
    try {
      await requirePermission(requiredPermission);
      return handler(req);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Access denied';

      return new Response(JSON.stringify({ error: errorMessage }), {
        status:
          error instanceof Error && error.message === 'Authentication required'
            ? 401
            : 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  };
}

/**
 * Page wrapper for RBAC protection
 */
export function withPageRBAC<T extends Record<string, unknown>>(
  component: (props: T) => Promise<React.ReactElement>,
  requiredPermission: Permission
) {
  return async function (props: T): Promise<React.ReactElement> {
    try {
      await requirePermission(requiredPermission);
      return component(props);
    } catch (error) {
      // Throw the error to let Next.js handle it properly
      throw new Error(
        error instanceof Error
          ? error.message
          : 'You do not have permission to access this page.'
      );
    }
  };
}

/**
 * Helper to create a super admin user (for initial setup)
 */
export async function createSuperAdmin(email: string): Promise<void> {
  try {
    await prisma.user.upsert({
      where: { email },
      create: {
        email,
        role: UserRole.SUPER_ADMIN,
        isActive: true,
      },
      update: {
        role: UserRole.SUPER_ADMIN,
        isActive: true,
      },
    });

    await logAuditEvent(AuditAction.USER_CREATED, 'User', undefined, {
      email,
      role: UserRole.SUPER_ADMIN,
      action: 'createSuperAdmin',
    });

    console.log(`[RBAC] Super admin created/updated: ${email}`);
  } catch (error) {
    console.error('[RBAC] Failed to create super admin:', error);
    throw error;
  }
}
