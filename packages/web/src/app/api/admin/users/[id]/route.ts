/**
 * Admin API for individual user management
 * Handles GET, PUT, DELETE operations for specific users
 */

import { NextRequest, NextResponse } from 'next/server';
import { UserRole, AuditAction } from '@prisma/client';
import { prisma } from '@/server/db';
import { createAdminApiHandler } from '@/lib/admin-middleware';
import { logAuditEvent, canManageUser } from '@/lib/rbac';
import { z } from 'zod';

// Validation schemas
const updateUserSchema = z.object({
  email: z.string().email().optional(),
  role: z.nativeEnum(UserRole).optional(),
  isActive: z.boolean().optional(),
});

const { GET, PUT, DELETE } = createAdminApiHandler(
  {
    // Get specific user
    async GET(req: NextRequest, { user: currentUser }) {
      try {
        const url = new URL(req.url);
        const userId = url.pathname.split('/').pop();

        if (!userId) {
          return NextResponse.json(
            { error: 'User ID is required' },
            { status: 400 }
          );
        }

        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            email: true,
            role: true,
            isActive: true,
            lastLogin: true,
            createdAt: true,
            updatedAt: true,
            _count: {
              select: {
                reviews: true,
                saved: true,
                sessions: true,
                auditLogs: true,
              },
            },
            reviews: {
              select: {
                id: true,
                rating: true,
                title: true,
                isApproved: true,
                createdAt: true,
                dropzone: {
                  select: {
                    id: true,
                    name: true,
                    country: true,
                  },
                },
              },
              orderBy: { createdAt: 'desc' },
              take: 10,
            },
          },
        });

        if (!user) {
          return NextResponse.json(
            { error: 'User not found' },
            { status: 404 }
          );
        }

        // Only super admins can view other super admins
        if (
          user.role === UserRole.SUPER_ADMIN &&
          currentUser.role !== UserRole.SUPER_ADMIN
        ) {
          return NextResponse.json(
            { error: 'Insufficient permissions' },
            { status: 403 }
          );
        }

        await logAuditEvent(
          AuditAction.USER_UPDATED, // Using as "viewed"
          'User',
          userId,
          { action: 'view' },
          currentUser.id
        );

        return NextResponse.json({ user });
      } catch (error) {
        console.error('[AdminAPI] Get user failed:', error);

        return NextResponse.json(
          { error: 'Failed to fetch user' },
          { status: 500 }
        );
      }
    },

    // Update user
    async PUT(req: NextRequest, { user: currentUser }) {
      try {
        const url = new URL(req.url);
        const userId = url.pathname.split('/').pop();

        if (!userId) {
          return NextResponse.json(
            { error: 'User ID is required' },
            { status: 400 }
          );
        }

        const body = await req.json();
        const data = updateUserSchema.parse(body);

        // Get the target user first
        const targetUser = await prisma.user.findUnique({
          where: { id: userId },
        });

        if (!targetUser) {
          return NextResponse.json(
            { error: 'User not found' },
            { status: 404 }
          );
        }

        // Check permissions for current user role
        if (!canManageUser(currentUser.role, targetUser.role)) {
          return NextResponse.json(
            { error: 'Insufficient permissions to modify this user' },
            { status: 403 }
          );
        }

        // Check permissions for new role if being changed
        if (data.role && !canManageUser(currentUser.role, data.role)) {
          return NextResponse.json(
            { error: `Insufficient permissions to assign role: ${data.role}` },
            { status: 403 }
          );
        }

        // Prevent self-deactivation for admins
        if (targetUser.id === currentUser.id && data.isActive === false) {
          return NextResponse.json(
            { error: 'Cannot deactivate your own account' },
            { status: 400 }
          );
        }

        // Prevent self-role-change
        if (
          targetUser.id === currentUser.id &&
          data.role &&
          data.role !== targetUser.role
        ) {
          return NextResponse.json(
            { error: 'Cannot change your own role' },
            { status: 400 }
          );
        }

        const updatedUser = await prisma.user.update({
          where: { id: userId },
          data: {
            ...(data.email && { email: data.email }),
            ...(data.role !== undefined && { role: data.role }),
            ...(data.isActive !== undefined && { isActive: data.isActive }),
          },
          select: {
            id: true,
            email: true,
            role: true,
            isActive: true,
            lastLogin: true,
            createdAt: true,
            updatedAt: true,
          },
        });

        // Log appropriate audit events
        const changes: string[] = [];
        if (data.role !== undefined && data.role !== targetUser.role) {
          changes.push('role');
          await logAuditEvent(
            AuditAction.USER_ROLE_CHANGED,
            'User',
            userId,
            {
              oldRole: targetUser.role,
              newRole: data.role,
            },
            currentUser.id
          );
        }

        if (
          data.isActive !== undefined &&
          data.isActive !== targetUser.isActive
        ) {
          changes.push('status');
          await logAuditEvent(
            data.isActive
              ? AuditAction.USER_ACTIVATED
              : AuditAction.USER_DEACTIVATED,
            'User',
            userId,
            {
              oldStatus: targetUser.isActive,
              newStatus: data.isActive,
            },
            currentUser.id
          );
        }

        if (data.email && data.email !== targetUser.email) {
          changes.push('email');
        }

        if (changes.length > 0) {
          await logAuditEvent(
            AuditAction.USER_UPDATED,
            'User',
            userId,
            {
              changes,
              oldData: {
                email: targetUser.email,
                role: targetUser.role,
                isActive: targetUser.isActive,
              },
              newData: {
                email: data.email || targetUser.email,
                role: data.role || targetUser.role,
                isActive:
                  data.isActive !== undefined
                    ? data.isActive
                    : targetUser.isActive,
              },
            },
            currentUser.id
          );
        }

        return NextResponse.json({ user: updatedUser });
      } catch (error) {
        console.error('[AdminAPI] Update user failed:', error);

        if (error instanceof z.ZodError) {
          return NextResponse.json(
            { error: 'Invalid request data', details: error.issues },
            { status: 400 }
          );
        }

        return NextResponse.json(
          { error: 'Failed to update user' },
          { status: 500 }
        );
      }
    },

    // Delete user (deactivate)
    async DELETE(req: NextRequest, { user: currentUser }) {
      try {
        const url = new URL(req.url);
        const userId = url.pathname.split('/').pop();

        if (!userId) {
          return NextResponse.json(
            { error: 'User ID is required' },
            { status: 400 }
          );
        }

        const targetUser = await prisma.user.findUnique({
          where: { id: userId },
        });

        if (!targetUser) {
          return NextResponse.json(
            { error: 'User not found' },
            { status: 404 }
          );
        }

        // Check permissions
        if (!canManageUser(currentUser.role, targetUser.role)) {
          return NextResponse.json(
            { error: 'Insufficient permissions to delete this user' },
            { status: 403 }
          );
        }

        // Prevent self-deletion
        if (targetUser.id === currentUser.id) {
          return NextResponse.json(
            { error: 'Cannot delete your own account' },
            { status: 400 }
          );
        }

        // Soft delete by deactivating
        await prisma.user.update({
          where: { id: userId },
          data: { isActive: false },
        });

        await logAuditEvent(
          AuditAction.USER_DEACTIVATED,
          'User',
          userId,
          {
            email: targetUser.email,
            role: targetUser.role,
            action: 'soft_delete',
          },
          currentUser.id
        );

        return NextResponse.json({ success: true });
      } catch (error) {
        console.error('[AdminAPI] Delete user failed:', error);

        return NextResponse.json(
          { error: 'Failed to delete user' },
          { status: 500 }
        );
      }
    },
  },
  UserRole.ADMIN
);

export { GET, PUT, DELETE };
