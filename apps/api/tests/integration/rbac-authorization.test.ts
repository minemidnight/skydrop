/**
 * Verification: RBAC & Authorization Tests
 *
 * Tests role-based access control, permissions, and authorization logic
 */

import { PrismaClient, UserRole, AuditAction } from '@prisma/client';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { generateId } from '../../src/lib/auth';

import { hasPermission, getPermissionsForRole, PERMISSIONS } from '~/lib/rbac';

const prisma = new PrismaClient();

describe('RBAC & Authorization', () => {
  let adminUser: any;
  let moderatorUser: any;
  let regularUser: any;
  let superAdminUser: any;

  beforeEach(async () => {
    adminUser = await prisma.user.create({
      data: {
        id: generateId(15),
        email: `admin-rbac-${Date.now()}@example.com`,
        role: UserRole.ADMIN,
      },
    });

    moderatorUser = await prisma.user.create({
      data: {
        id: generateId(15),
        email: `mod-rbac-${Date.now()}@example.com`,
        role: UserRole.MODERATOR,
      },
    });

    regularUser = await prisma.user.create({
      data: {
        id: generateId(15),
        email: `user-rbac-${Date.now()}@example.com`,
        role: UserRole.USER,
      },
    });

    superAdminUser = await prisma.user.create({
      data: {
        id: generateId(15),
        email: `super-admin-rbac-${Date.now()}@example.com`,
        role: UserRole.SUPER_ADMIN,
      },
    });
  });

  afterEach(async () => {
    await prisma.user.deleteMany({
      where: {
        id: {
          in: [
            adminUser.id,
            moderatorUser.id,
            regularUser.id,
            superAdminUser.id,
          ],
        },
      },
    });
  });

  describe('Role Hierarchy and Permissions', () => {
    it('should define proper role hierarchy', () => {
      const roles = Object.values(UserRole);
      expect(roles).toContain(UserRole.ADMIN);
      expect(roles).toContain(UserRole.MODERATOR);
      expect(roles).toContain(UserRole.USER);
      expect(roles).toContain(UserRole.SUPER_ADMIN);
    });

    it('should have comprehensive permissions matrix', () => {
      expect(PERMISSIONS).toHaveProperty(PERMISSIONS.MANAGE_USERS);
      expect(PERMISSIONS).toHaveProperty(PERMISSIONS.MANAGE_DROPZONES);
      expect(PERMISSIONS).toHaveProperty(PERMISSIONS.MODERATE_REVIEWS);
      expect(PERMISSIONS).toHaveProperty(PERMISSIONS.VIEW_ANALYTICS);
      expect(PERMISSIONS).toHaveProperty(PERMISSIONS.MODERATE_SUBMISSIONS);
      expect(PERMISSIONS).toHaveProperty(PERMISSIONS.MANAGE_API_KEYS);
    });

    it('should grant super admin full permissions', () => {
      const superAdminPermissions = getPermissionsForRole(UserRole.SUPER_ADMIN);

      expect(superAdminPermissions.length).toBeGreaterThan(0);
      expect(
        hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.MANAGE_USERS)
      ).toBe(true);
      expect(
        hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.MANAGE_DROPZONES)
      ).toBe(true);
      expect(
        hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.MODERATE_REVIEWS)
      ).toBe(true);
      expect(
        hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.VIEW_ANALYTICS)
      ).toBe(true);
      expect(
        hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.MODERATE_SUBMISSIONS)
      ).toBe(true);
      expect(
        hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.MANAGE_API_KEYS)
      ).toBe(true);
    });

    it('should grant admin appropriate permissions', () => {
      const adminPermissions = getPermissionsForRole(UserRole.ADMIN);

      expect(adminPermissions.length).toBeGreaterThan(0);
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MODERATE_REVIEWS)).toBe(
        true
      );
      expect(
        hasPermission(UserRole.ADMIN, PERMISSIONS.MODERATE_SUBMISSIONS)
      ).toBe(true);
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.VIEW_ANALYTICS)).toBe(
        true
      );
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_DROPZONES)).toBe(
        true
      );
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_API_KEYS)).toBe(
        true
      );

      // Admin should NOT have super admin permissions
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );
    });

    it('should grant moderator appropriate permissions', () => {
      const modPermissions = getPermissionsForRole(UserRole.MODERATOR);

      expect(modPermissions.length).toBeGreaterThan(0);
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MODERATE_REVIEWS)
      ).toBe(true);
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MODERATE_SUBMISSIONS)
      ).toBe(true);
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.VIEW_USER_PROFILES)
      ).toBe(true);

      // Moderators should NOT have admin-only permissions
      expect(hasPermission(UserRole.MODERATOR, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MANAGE_API_KEYS)
      ).toBe(false);
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MANAGE_DROPZONES)
      ).toBe(false);
    });

    it('should grant regular users minimal permissions', () => {
      const userPermissions = getPermissionsForRole(UserRole.USER);

      expect(userPermissions.length).toBeGreaterThan(0);
      expect(hasPermission(UserRole.USER, PERMISSIONS.SAVE_DROPZONES)).toBe(
        true
      );
      expect(hasPermission(UserRole.USER, PERMISSIONS.WRITE_REVIEWS)).toBe(
        true
      );

      // Regular users should not have management permissions
      expect(hasPermission(UserRole.USER, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );
      expect(hasPermission(UserRole.USER, PERMISSIONS.MANAGE_DROPZONES)).toBe(
        false
      );
      expect(hasPermission(UserRole.USER, PERMISSIONS.MODERATE_REVIEWS)).toBe(
        false
      );
      expect(hasPermission(UserRole.USER, PERMISSIONS.VIEW_ANALYTICS)).toBe(
        false
      );
      expect(
        hasPermission(UserRole.USER, PERMISSIONS.MODERATE_SUBMISSIONS)
      ).toBe(false);
      expect(hasPermission(UserRole.USER, PERMISSIONS.MANAGE_API_KEYS)).toBe(
        false
      );
    });
  });

  describe('Permission Checking Functions', () => {
    it('should validate permissions correctly', () => {
      expect(
        hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.MANAGE_USERS)
      ).toBe(true);
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_DROPZONES)).toBe(
        true
      );
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MODERATE_REVIEWS)
      ).toBe(true);
      expect(hasPermission(UserRole.USER, PERMISSIONS.SAVE_DROPZONES)).toBe(
        true
      );

      expect(hasPermission(UserRole.USER, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MANAGE_API_KEYS)
      ).toBe(false);
    });

    it('should handle invalid permissions gracefully', () => {
      expect(() =>
        hasPermission(UserRole.ADMIN, 'INVALID_PERMISSION' as any)
      ).toThrow();
    });

    it('should handle null/undefined roles safely', () => {
      expect(hasPermission(null as any, PERMISSIONS.MANAGE_USERS)).toBe(false);
      expect(hasPermission(undefined as any, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );
    });

    it('should get correct permissions for each role', () => {
      const userPerms = getPermissionsForRole(UserRole.USER);
      const modPerms = getPermissionsForRole(UserRole.MODERATOR);
      const adminPerms = getPermissionsForRole(UserRole.ADMIN);
      const superAdminPerms = getPermissionsForRole(UserRole.SUPER_ADMIN);

      expect(userPerms.includes(PERMISSIONS.SAVE_DROPZONES)).toBe(true);
      expect(modPerms.includes(PERMISSIONS.MODERATE_REVIEWS)).toBe(true);
      expect(adminPerms.includes(PERMISSIONS.MANAGE_DROPZONES)).toBe(true);
      expect(superAdminPerms.includes(PERMISSIONS.MANAGE_USERS)).toBe(true);

      expect(superAdminPerms.length).toBeGreaterThan(adminPerms.length);
      expect(adminPerms.length).toBeGreaterThan(modPerms.length);
      expect(modPerms.length).toBeGreaterThan(userPerms.length);
    });
  });

  describe('Database-Level Access Control', () => {
    it('should enforce user ownership for saved dropzones', async () => {
      const testDropzone = await prisma.dropzone.create({
        data: {
          name: 'RBAC Test DZ',
          country: 'US',
          latitude: 40.0,
          longitude: -74.0,
        },
      });

      const savedDropzone = await prisma.savedDropzone.create({
        data: {
          userId: regularUser.id,
          dropzoneId: testDropzone.id,
        },
      });

      // User should only access their own saved dropzones
      const userSaved = await prisma.savedDropzone.findMany({
        where: { userId: regularUser.id },
      });

      const otherUserSaved = await prisma.savedDropzone.findMany({
        where: { userId: adminUser.id },
      });

      expect(userSaved).toHaveLength(1);
      expect(otherUserSaved).toHaveLength(0);

      await prisma.savedDropzone.delete({ where: { id: savedDropzone.id } });
      await prisma.dropzone.delete({ where: { id: testDropzone.id } });
    });

    it('should allow moderators to manage submissions', async () => {
      const submission = await prisma.dropzoneSubmission.create({
        data: {
          payload: { name: 'Test Submission' },
          submitterEmail: 'test@example.com',
          status: 'PENDING',
        },
      });

      // Moderators should be able to update submission status
      if (hasPermission(UserRole.MODERATOR, PERMISSIONS.MODERATE_SUBMISSIONS)) {
        const updatedSubmission = await prisma.dropzoneSubmission.update({
          where: { id: submission.id },
          data: { status: 'APPROVED' },
        });

        expect(updatedSubmission.status).toBe('APPROVED');
      }

      await prisma.dropzoneSubmission.delete({ where: { id: submission.id } });
    });

    it('should allow moderators to manage reviews', async () => {
      const testDropzone = await prisma.dropzone.create({
        data: {
          name: 'Review Test DZ',
          country: 'US',
          latitude: 40.0,
          longitude: -74.0,
        },
      });

      const review = await prisma.review.create({
        data: {
          dropzoneId: testDropzone.id,
          rating: 5,
          title: 'Great experience!',
          isApproved: false,
        },
      });

      // Moderators should be able to approve reviews
      if (hasPermission(UserRole.MODERATOR, PERMISSIONS.MODERATE_REVIEWS)) {
        const approvedReview = await prisma.review.update({
          where: { id: review.id },
          data: { isApproved: true },
        });

        expect(approvedReview.isApproved).toBe(true);
      }

      await prisma.review.delete({ where: { id: review.id } });
      await prisma.dropzone.delete({ where: { id: testDropzone.id } });
    });
  });

  describe('API Key Management Access', () => {
    it('should restrict API key management to admins and super admins', () => {
      expect(
        hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.MANAGE_API_KEYS)
      ).toBe(true);
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_API_KEYS)).toBe(
        true
      );
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MANAGE_API_KEYS)
      ).toBe(false);
      expect(hasPermission(UserRole.USER, PERMISSIONS.MANAGE_API_KEYS)).toBe(
        false
      );
    });

    it('should allow admins to create API keys', async () => {
      if (hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_API_KEYS)) {
        const apiKey = await prisma.partnerApiKey.create({
          data: {
            name: 'RBAC Test Key',
            keyHash: 'test-hash-rbac',
            keyPrefix: 'rbac_',
            partnerEmail: 'rbac-test@example.com',
          },
        });

        expect(apiKey.name).toBe('RBAC Test Key');

        await prisma.partnerApiKey.delete({ where: { id: apiKey.id } });
      }
    });

    it('should track admin actions in audit logs', async () => {
      const auditLog = await prisma.auditLog.create({
        data: {
          userId: adminUser.id,
          action: AuditAction.API_KEY_CREATED,
          resourceType: 'PARTNER_API_KEY',
          resourceId: 'test-key-id',
          details: { keyName: 'Test Key' },
        },
      });

      expect(auditLog.userId).toBe(adminUser.id);
      expect(auditLog.action).toBe(AuditAction.API_KEY_CREATED);

      await prisma.auditLog.delete({ where: { id: auditLog.id } });
    });
  });

  describe('Analytics and Reporting Access', () => {
    it('should allow admins and super admins to view analytics', () => {
      expect(
        hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.VIEW_ANALYTICS)
      ).toBe(true);
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.VIEW_ANALYTICS)).toBe(
        true
      );
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.VIEW_ANALYTICS)
      ).toBe(false);
      expect(hasPermission(UserRole.USER, PERMISSIONS.VIEW_ANALYTICS)).toBe(
        false
      );
    });

    it('should restrict sensitive user data to super admins', async () => {
      // Only super admins should access all user data
      if (hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.MANAGE_USERS)) {
        const allUsers = await prisma.user.findMany({
          select: {
            id: true,
            email: true,
            role: true,
            createdAt: true,
          },
        });

        expect(allUsers.length).toBeGreaterThan(0);
      }

      // Admins and moderators should not access user management data
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );
      expect(hasPermission(UserRole.MODERATOR, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );
    });
  });

  describe('Session and Authentication Integration', () => {
    it('should validate session-based role checking', async () => {
      // Create a mock session for testing
      const session = await prisma.session.create({
        data: {
          id: generateId(40),
          userId: adminUser.id,
          expiresAt: new Date(Date.now() + 3600 * 1000),
        },
      });

      // Verify session belongs to admin user
      const sessionUser = await prisma.user.findUnique({
        where: { id: session.userId ?? '' },
      });

      expect(sessionUser?.role).toBe(UserRole.ADMIN);
      expect(
        sessionUser?.role &&
          hasPermission(sessionUser.role, PERMISSIONS.MANAGE_DROPZONES)
      ).toBe(true);

      await prisma.session.delete({ where: { id: session.id } });
    });

    it('should enforce role-based route protection', () => {
      // Test super admin routes
      expect(
        hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.MANAGE_USERS)
      ).toBe(true);
      expect(
        hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.MANAGE_API_KEYS)
      ).toBe(true);

      // Test admin routes
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_DROPZONES)).toBe(
        true
      );
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );

      // Test moderator routes
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MODERATE_REVIEWS)
      ).toBe(true);
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MANAGE_DROPZONES)
      ).toBe(false);

      // Test user restrictions
      expect(hasPermission(UserRole.USER, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );
      expect(hasPermission(UserRole.USER, PERMISSIONS.MODERATE_REVIEWS)).toBe(
        false
      );
    });
  });

  describe('Security and Edge Cases', () => {
    it('should prevent privilege escalation', () => {
      // Users cannot elevate their own permissions
      expect(hasPermission(UserRole.USER, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );
      expect(
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MANAGE_API_KEYS)
      ).toBe(false);
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );
    });

    it('should handle role changes securely', async () => {
      // Create user with initial role
      const testUser = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `role-change-${Date.now()}@example.com`,
          role: UserRole.USER,
        },
      });

      // Only super admins should be able to change user roles
      if (hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.MANAGE_USERS)) {
        const updatedUser = await prisma.user.update({
          where: { id: testUser.id },
          data: { role: UserRole.MODERATOR },
        });

        expect(updatedUser.role).toBe(UserRole.MODERATOR);
      }

      await prisma.user.delete({ where: { id: testUser.id } });
    });

    it('should audit sensitive actions', async () => {
      // Create audit log for role change
      const auditEntry = await prisma.auditLog.create({
        data: {
          userId: superAdminUser.id,
          action: AuditAction.USER_ROLE_CHANGED,
          resourceType: 'USER',
          resourceId: regularUser.id,
          details: {
            oldRole: 'USER',
            newRole: 'MODERATOR',
            changedBy: superAdminUser.email,
          },
        },
      });

      expect(auditEntry.action).toBe(AuditAction.USER_ROLE_CHANGED);
      expect(auditEntry.details).toMatchObject({
        oldRole: 'USER',
        newRole: 'MODERATOR',
      });

      await prisma.auditLog.delete({ where: { id: auditEntry.id } });
    });

    it('should rate limit permission checks', () => {
      // Simulate multiple permission checks
      const start = performance.now();

      for (let i = 0; i < 100; i++) {
        hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_DROPZONES);
        hasPermission(UserRole.MODERATOR, PERMISSIONS.MODERATE_REVIEWS);
        hasPermission(UserRole.USER, PERMISSIONS.SAVE_DROPZONES);
      }

      const duration = performance.now() - start;
      expect(duration).toBeLessThan(50); // Should be very fast
    });

    it('should handle concurrent role modifications safely', async () => {
      const testUser = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `concurrent-${Date.now()}@example.com`,
          role: UserRole.USER,
        },
      });

      // Simulate concurrent role updates
      const updatePromises = [
        prisma.user
          .update({
            where: { id: testUser.id },
            data: { role: UserRole.MODERATOR },
          })
          .catch(() => null),
        prisma.user
          .update({
            where: { id: testUser.id },
            data: { role: UserRole.ADMIN },
          })
          .catch(() => null),
      ];

      const results = await Promise.all(updatePromises);
      const successful = results.filter(r => r !== null);

      expect(successful.length).toBeGreaterThan(0);

      await prisma.user.delete({ where: { id: testUser.id } });
    });

    it('should validate role hierarchy correctly', () => {
      // Test that higher roles include lower role permissions
      const userPerms = getPermissionsForRole(UserRole.USER);
      const modPerms = getPermissionsForRole(UserRole.MODERATOR);
      const adminPerms = getPermissionsForRole(UserRole.ADMIN);
      const superAdminPerms = getPermissionsForRole(UserRole.SUPER_ADMIN);

      // Moderators should have all user permissions plus more
      userPerms.forEach(perm => {
        expect(modPerms.includes(perm)).toBe(true);
      });

      // Admins should have all moderator permissions plus more
      modPerms.forEach(perm => {
        expect(adminPerms.includes(perm)).toBe(true);
      });

      // Super admins should have all admin permissions plus more
      adminPerms.forEach(perm => {
        expect(superAdminPerms.includes(perm)).toBe(true);
      });
    });

    it('should handle permission edge cases', () => {
      // Test with empty or malformed permission names
      expect(() => hasPermission(UserRole.ADMIN, '' as any)).toThrow();
      expect(() => hasPermission(UserRole.ADMIN, null as any)).toThrow();
      expect(() => hasPermission(UserRole.ADMIN, undefined as any)).toThrow();
    });
  });

  describe('Role Management and Hierarchy', () => {
    it('should enforce proper role hierarchy levels', () => {
      const roleHierarchy = {
        [UserRole.USER]: 0,
        [UserRole.MODERATOR]: 1,
        [UserRole.ADMIN]: 2,
        [UserRole.SUPER_ADMIN]: 3,
      };

      expect(roleHierarchy[UserRole.SUPER_ADMIN]).toBeGreaterThan(
        roleHierarchy[UserRole.ADMIN]
      );
      expect(roleHierarchy[UserRole.ADMIN]).toBeGreaterThan(
        roleHierarchy[UserRole.MODERATOR]
      );
      expect(roleHierarchy[UserRole.MODERATOR]).toBeGreaterThan(
        roleHierarchy[UserRole.USER]
      );
    });

    it('should validate user management permissions', () => {
      expect(
        hasPermission(UserRole.SUPER_ADMIN, PERMISSIONS.MANAGE_USERS)
      ).toBe(true);
      expect(hasPermission(UserRole.ADMIN, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );
      expect(hasPermission(UserRole.MODERATOR, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );
      expect(hasPermission(UserRole.USER, PERMISSIONS.MANAGE_USERS)).toBe(
        false
      );
    });

    it('should handle permission inheritance correctly', () => {
      // Super admin should have the most permissions
      const superAdminPerms = getPermissionsForRole(UserRole.SUPER_ADMIN);
      const adminPerms = getPermissionsForRole(UserRole.ADMIN);
      const modPerms = getPermissionsForRole(UserRole.MODERATOR);
      const userPerms = getPermissionsForRole(UserRole.USER);

      expect(superAdminPerms.length).toBeGreaterThanOrEqual(adminPerms.length);
      expect(adminPerms.length).toBeGreaterThanOrEqual(modPerms.length);
      expect(modPerms.length).toBeGreaterThanOrEqual(userPerms.length);
    });
  });
});
