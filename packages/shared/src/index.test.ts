import { describe, it, expect, vi } from 'vitest';

import {
  UserRole,
  PERMISSIONS,
  getPermissionsForRole,
  hasPermission,
  type Permission,
} from './index';

// Mock the logger to avoid console output during tests
vi.mock('./logger.js', () => ({
  default: {
    warn: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

describe('UserRole enum', () => {
  it('should have all expected roles', () => {
    expect(UserRole.USER).toBe('USER');
    expect(UserRole.MODERATOR).toBe('MODERATOR');
    expect(UserRole.ADMIN).toBe('ADMIN');
    expect(UserRole.SUPER_ADMIN).toBe('SUPER_ADMIN');
  });

  it('should have exactly 4 roles', () => {
    const roles = Object.values(UserRole);
    expect(roles).toHaveLength(4);
  });
});

describe('PERMISSIONS constant', () => {
  it('should have all expected permissions', () => {
    expect(PERMISSIONS.MANAGE_USERS).toBe('manage:users');
    expect(PERMISSIONS.MANAGE_DROPZONES).toBe('manage:dropzones');
    expect(PERMISSIONS.MODERATE_REVIEWS).toBe('moderate:reviews');
    expect(PERMISSIONS.MODERATE_SUBMISSIONS).toBe('moderate:submissions');
    expect(PERMISSIONS.VIEW_ANALYTICS).toBe('view:analytics');
    expect(PERMISSIONS.VIEW_USER_PROFILES).toBe('view:user_profiles');
    expect(PERMISSIONS.MANAGE_API_KEYS).toBe('manage:api_keys');
    expect(PERMISSIONS.SAVE_DROPZONES).toBe('save:dropzones');
    expect(PERMISSIONS.WRITE_REVIEWS).toBe('write:reviews');
  });

  it('should have exactly 9 permissions', () => {
    const permissions = Object.values(PERMISSIONS);
    expect(permissions).toHaveLength(9);
  });

  it('should have unique permission values', () => {
    const permissions = Object.values(PERMISSIONS);
    const uniquePermissions = new Set(permissions);
    expect(uniquePermissions.size).toBe(permissions.length);
  });
});

describe('getPermissionsForRole', () => {
  it('should return correct permissions for USER role', () => {
    const permissions = getPermissionsForRole(UserRole.USER);
    expect(permissions).toEqual([
      PERMISSIONS.SAVE_DROPZONES,
      PERMISSIONS.WRITE_REVIEWS,
    ]);
  });

  it('should return correct permissions for MODERATOR role', () => {
    const permissions = getPermissionsForRole(UserRole.MODERATOR);
    expect(permissions).toEqual([
      PERMISSIONS.SAVE_DROPZONES,
      PERMISSIONS.WRITE_REVIEWS,
      PERMISSIONS.MODERATE_REVIEWS,
      PERMISSIONS.MODERATE_SUBMISSIONS,
      PERMISSIONS.VIEW_USER_PROFILES,
    ]);
  });

  it('should return correct permissions for ADMIN role', () => {
    const permissions = getPermissionsForRole(UserRole.ADMIN);
    expect(permissions).toEqual([
      PERMISSIONS.SAVE_DROPZONES,
      PERMISSIONS.WRITE_REVIEWS,
      PERMISSIONS.MODERATE_REVIEWS,
      PERMISSIONS.MODERATE_SUBMISSIONS,
      PERMISSIONS.VIEW_USER_PROFILES,
      PERMISSIONS.MANAGE_DROPZONES,
      PERMISSIONS.MANAGE_API_KEYS,
      PERMISSIONS.VIEW_ANALYTICS,
    ]);
  });

  it('should return all permissions for SUPER_ADMIN role', () => {
    const permissions = getPermissionsForRole(UserRole.SUPER_ADMIN);
    const allPermissions = Object.values(PERMISSIONS);
    expect(permissions).toEqual(allPermissions);
    expect(permissions).toHaveLength(9);
  });

  it('should return empty array for invalid role', () => {
    const permissions = getPermissionsForRole('INVALID_ROLE' as UserRole);
    expect(permissions).toEqual([]);
  });
});

describe('hasPermission', () => {
  describe('USER role permissions', () => {
    it('should allow USER to save dropzones', () => {
      expect(hasPermission(UserRole.USER, PERMISSIONS.SAVE_DROPZONES)).toBe(
        true
      );
    });

    it('should allow USER to write reviews', () => {
      expect(hasPermission(UserRole.USER, PERMISSIONS.WRITE_REVIEWS)).toBe(
        true
      );
    });

    it('should not allow USER to manage dropzones', () => {
      expect(hasPermission(UserRole.USER, PERMISSIONS.MANAGE_DROPZONES)).toBe(
        false
      );
    });

    it('should not allow USER to moderate reviews', () => {
      expect(hasPermission(UserRole.USER, PERMISSIONS.MODERATE_REVIEWS)).toBe(
        false
      );
    });

    it('should not allow USER to view analytics', () => {
      expect(hasPermission(UserRole.USER, PERMISSIONS.VIEW_ANALYTICS)).toBe(
        false
      );
    });
  });

  describe('MODERATOR role permissions', () => {
    it('should allow MODERATOR to moderate reviews', () => {
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MODERATE_REVIEWS)
      ).toBe(true);
    });

    it('should allow MODERATOR to moderate submissions', () => {
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MODERATE_SUBMISSIONS)
      ).toBe(true);
    });

    it('should allow MODERATOR to view user profiles', () => {
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.VIEW_USER_PROFILES)
      ).toBe(true);
    });

    it('should inherit USER permissions', () => {
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.SAVE_DROPZONES)
      ).toBe(true);
      expect(hasPermission(UserRole.MODERATOR, PERMISSIONS.WRITE_REVIEWS)).toBe(
        true
      );
    });

    it('should not allow MODERATOR to manage dropzones', () => {
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MANAGE_DROPZONES)
      ).toBe(false);
    });

    it('should not allow MODERATOR to manage API keys', () => {
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MANAGE_API_KEYS)
      ).toBe(false);
    });
  });

  describe('ADMIN role permissions', () => {
    it('should allow ADMIN to manage dropzones', () => {
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_DROPZONES)).toBe(
        true
      );
    });

    it('should allow ADMIN to manage API keys', () => {
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_API_KEYS)).toBe(
        true
      );
    });

    it('should allow ADMIN to view analytics', () => {
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.VIEW_ANALYTICS)).toBe(
        true
      );
    });

    it('should inherit MODERATOR permissions', () => {
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MODERATE_REVIEWS)).toBe(
        true
      );
      expect(
        hasPermission(UserRole.ADMIN, PERMISSIONS.MODERATE_SUBMISSIONS)
      ).toBe(true);
      expect(
        hasPermission(UserRole.ADMIN, PERMISSIONS.VIEW_USER_PROFILES)
      ).toBe(true);
    });

    it('should inherit USER permissions', () => {
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.SAVE_DROPZONES)).toBe(
        true
      );
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.WRITE_REVIEWS)).toBe(
        true
      );
    });

    it('should not allow ADMIN to manage users', () => {
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );
    });
  });

  describe('SUPER_ADMIN role permissions', () => {
    it('should allow SUPER_ADMIN all permissions', () => {
      const allPermissions = Object.values(PERMISSIONS);
      allPermissions.forEach(permission => {
        expect(hasPermission(UserRole.SUPER_ADMIN, permission)).toBe(true);
      });
    });

    it('should allow SUPER_ADMIN to manage users', () => {
      expect(
        hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.MANAGE_USERS)
      ).toBe(true);
    });
  });

  describe('Edge cases and error handling', () => {
    it('should return false for null role', () => {
      expect(hasPermission(null, PERMISSIONS.SAVE_DROPZONES)).toBe(false);
    });

    it('should return false for undefined role', () => {
      expect(hasPermission(undefined, PERMISSIONS.SAVE_DROPZONES)).toBe(false);
    });

    it('should return false for empty string role', () => {
      expect(hasPermission('', PERMISSIONS.SAVE_DROPZONES)).toBe(false);
    });

    it('should return false for invalid role', () => {
      expect(hasPermission('INVALID_ROLE', PERMISSIONS.SAVE_DROPZONES)).toBe(
        false
      );
    });

    it('should handle invalid permission gracefully', async () => {
      const mockLogger = await import('./logger.js');
      const result = hasPermission(
        UserRole.USER,
        'invalid:permission' as Permission
      );

      expect(result).toBe(false);
      expect(mockLogger.default.warn).toHaveBeenCalledWith(
        { permission: 'invalid:permission' },
        'Invalid permission check'
      );
    });

    it('should handle string role that matches enum value', () => {
      expect(hasPermission('USER', PERMISSIONS.SAVE_DROPZONES)).toBe(true);
      expect(hasPermission('ADMIN', PERMISSIONS.MANAGE_DROPZONES)).toBe(true);
    });
  });

  describe('Permission hierarchy validation', () => {
    it('should ensure higher roles have all permissions of lower roles', () => {
      const userPermissions = getPermissionsForRole(UserRole.USER);
      const moderatorPermissions = getPermissionsForRole(UserRole.MODERATOR);
      const adminPermissions = getPermissionsForRole(UserRole.ADMIN);
      const superAdminPermissions = getPermissionsForRole(UserRole.SUPER_ADMIN);

      // MODERATOR should have all USER permissions
      userPermissions.forEach(permission => {
        expect(moderatorPermissions).toContain(permission);
      });

      // ADMIN should have all MODERATOR permissions
      moderatorPermissions.forEach(permission => {
        expect(adminPermissions).toContain(permission);
      });

      // SUPER_ADMIN should have all ADMIN permissions
      adminPermissions.forEach(permission => {
        expect(superAdminPermissions).toContain(permission);
      });
    });

    it('should ensure SUPER_ADMIN has all possible permissions', () => {
      const superAdminPermissions = getPermissionsForRole(UserRole.SUPER_ADMIN);
      const allPermissions = Object.values(PERMISSIONS);

      expect(superAdminPermissions).toHaveLength(allPermissions.length);
      allPermissions.forEach(permission => {
        expect(superAdminPermissions).toContain(permission);
      });
    });

    it('should ensure each role has unique additional permissions', () => {
      const userPermissions = new Set(getPermissionsForRole(UserRole.USER));
      const moderatorPermissions = new Set(
        getPermissionsForRole(UserRole.MODERATOR)
      );
      const adminPermissions = new Set(getPermissionsForRole(UserRole.ADMIN));

      // MODERATOR should have permissions USER doesn't have
      const moderatorOnlyPermissions = [...moderatorPermissions].filter(
        p => !userPermissions.has(p)
      );
      expect(moderatorOnlyPermissions.length).toBeGreaterThan(0);

      // ADMIN should have permissions MODERATOR doesn't have
      const adminOnlyPermissions = [...adminPermissions].filter(
        p => !moderatorPermissions.has(p)
      );
      expect(adminOnlyPermissions.length).toBeGreaterThan(0);
    });
  });

  describe('Performance and consistency', () => {
    it('should return consistent results for multiple calls', () => {
      const role = UserRole.ADMIN;
      const permission = PERMISSIONS.MANAGE_DROPZONES;

      const result1 = hasPermission(role, permission);
      const result2 = hasPermission(role, permission);
      const result3 = hasPermission(role, permission);

      expect(result1).toBe(result2);
      expect(result2).toBe(result3);
      expect(result1).toBe(true);
    });

    it('should handle rapid successive calls efficiently', () => {
      const start = performance.now();

      for (let i = 0; i < 1000; i++) {
        hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_DROPZONES);
      }

      const end = performance.now();
      const duration = end - start;

      // Should complete 1000 calls in reasonable time (less than 100ms)
      expect(duration).toBeLessThan(100);
    });
  });
});
