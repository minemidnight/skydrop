import { UserRole } from '@prisma/client';

export const PERMISSIONS = {
  MANAGE_USERS: 'manage:users',
  MANAGE_DROPZONES: 'manage:dropzones',
  MODERATE_REVIEWS: 'moderate:reviews',
  VIEW_ANALYTICS: 'view:analytics',
  MODERATE_SUBMISSIONS: 'moderate:submissions',
  MANAGE_API_KEYS: 'manage:api_keys',
  SAVE_DROPZONES: 'save:dropzones',
  WRITE_REVIEWS: 'write:reviews',
  VIEW_USER_PROFILES: 'view:user_profiles',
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
  role: UserRole | null | undefined,
  permission: Permission
): boolean {
  if (!role) return false;
  if (!Object.values(PERMISSIONS).includes(permission)) {
    throw new Error(`Invalid permission: ${permission}`);
  }
  return getPermissionsForRole(role).includes(permission);
}
