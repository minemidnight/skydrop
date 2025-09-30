// Import the generated UserRole enum, which is now the single source of truth.
import { UserRole } from '@skydrop/types';

import logger from './logger.js';

// Re-export the enum for consumers of this package.
export { UserRole };
export * from './domains.js';
export * from './hosts.js';
export { logger };

// The rest of the RBAC logic remains the same but is now powered by the generated enum.
export const PERMISSIONS = {
  // User Management
  MANAGE_USERS: 'manage:users',

  // Content Management
  MANAGE_DROPZONES: 'manage:dropzones',
  MODERATE_REVIEWS: 'moderate:reviews',
  MODERATE_SUBMISSIONS: 'moderate:submissions',

  // Analytics
  VIEW_ANALYTICS: 'view:analytics',
  VIEW_USER_PROFILES: 'view:user_profiles',

  // Technical Management
  MANAGE_API_KEYS: 'manage:api_keys',

  // General User Permissions
  SAVE_DROPZONES: 'save:dropzones',
  WRITE_REVIEWS: 'write:reviews',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.USER]: [PERMISSIONS.SAVE_DROPZONES, PERMISSIONS.WRITE_REVIEWS],
  [UserRole.MODERATOR]: [
    PERMISSIONS.SAVE_DROPZONES,
    PERMISSIONS.WRITE_REVIEWS,
    PERMISSIONS.MODERATE_REVIEWS,
    PERMISSIONS.MODERATE_SUBMISSIONS,
    PERMISSIONS.VIEW_USER_PROFILES,
  ],
  [UserRole.ADMIN]: [
    PERMISSIONS.SAVE_DROPZONES,
    PERMISSIONS.WRITE_REVIEWS,
    PERMISSIONS.MODERATE_REVIEWS,
    PERMISSIONS.MODERATE_SUBMISSIONS,
    PERMISSIONS.VIEW_USER_PROFILES,
    PERMISSIONS.MANAGE_DROPZONES,
    PERMISSIONS.MANAGE_API_KEYS,
    PERMISSIONS.VIEW_ANALYTICS,
  ],
  [UserRole.SUPER_ADMIN]: Object.values(PERMISSIONS),
};

export function getPermissionsForRole(role: UserRole): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function hasPermission(
  role: UserRole | string | null | undefined,
  permission: Permission
): boolean {
  if (!role) return false;
  if (!Object.values(PERMISSIONS).includes(permission)) {
    logger.warn({ permission }, 'Invalid permission check');
    return false;
  }
  return getPermissionsForRole(role as UserRole).includes(permission);
}
