/**
 * Admin API for user management
 * Handles CRUD operations for users with RBAC
 */

import { NextRequest, NextResponse } from 'next/server';
import { UserRole, AuditAction } from '@prisma/client';
import { prisma } from '@/server/db';
import { createAdminApiHandler } from '@/lib/admin-middleware';
import { logAuditEvent, canManageUser } from '@/lib/rbac';
import { z } from 'zod';

// Validation schemas
const createUserSchema = z.object({
  email: z.string().email(),
  role: z.nativeEnum(UserRole),
  isActive: z.boolean().default(true),
});

// Removed unused updateUserSchema - using individual schema in [id]/route.ts

const querySchema = z.object({
  page: z
    .string()
    .default('1')
    .transform(v => parseInt(v, 10)),
  limit: z
    .string()
    .default('20')
    .transform(v => Math.min(parseInt(v, 10), 100)),
  role: z.nativeEnum(UserRole).optional(),
  isActive: z
    .string()
    .transform(v => v === 'true')
    .optional(),
  search: z.string().optional(),
});

const { GET, POST } = createAdminApiHandler(
  {
    // Get users list
    async GET(req: NextRequest, { user: currentUser }) {
      try {
        const { searchParams } = new URL(req.url);
        const query = querySchema.parse({
          page: searchParams.get('page') || '1',
          limit: searchParams.get('limit') || '20',
          role: searchParams.get('role') || undefined,
          isActive: searchParams.get('isActive') || undefined,
          search: searchParams.get('search') || undefined,
        });

        const { page, limit, role, isActive, search } = query;
        const skip = (page - 1) * limit;

        // Build where clause
        const where: {
          role?: UserRole | { not: UserRole };
          isActive?: boolean;
          email?: { contains: string; mode: 'insensitive' };
        } = {};

        if (role !== undefined) {
          where.role = role;
        }

        if (isActive !== undefined) {
          where.isActive = isActive;
        }

        if (search) {
          where.email = {
            contains: search,
            mode: 'insensitive',
          };
        }

        // Only super admins can see other super admins
        if (currentUser.role !== UserRole.SUPER_ADMIN) {
          where.role = {
            not: UserRole.SUPER_ADMIN,
          };
        }

        const [users, total] = await Promise.all([
          prisma.user.findMany({
            where,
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
                },
              },
            },
            orderBy: [{ role: 'desc' }, { createdAt: 'desc' }],
            skip,
            take: limit,
          }),
          prisma.user.count({ where }),
        ]);

        const totalPages = Math.ceil(total / limit);

        await logAuditEvent(
          AuditAction.USER_UPDATED, // Using as "viewed"
          'User',
          undefined,
          { action: 'list', query, total },
          currentUser.id
        );

        return NextResponse.json({
          users,
          pagination: {
            page,
            limit,
            total,
            totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1,
          },
        });
      } catch (error) {
        console.error('[AdminAPI] Get users failed:', error);

        return NextResponse.json(
          { error: 'Failed to fetch users' },
          { status: 500 }
        );
      }
    },

    // Create new user
    async POST(req: NextRequest, { user: currentUser }) {
      try {
        const body = await req.json();
        const data = createUserSchema.parse(body);

        // Check if current user can manage the requested role
        if (!canManageUser(currentUser.role, data.role)) {
          return NextResponse.json(
            {
              error: `Insufficient permissions to create user with role: ${data.role}`,
            },
            { status: 403 }
          );
        }

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
          where: { email: data.email },
        });

        if (existingUser) {
          return NextResponse.json(
            { error: 'User with this email already exists' },
            { status: 400 }
          );
        }

        const user = await prisma.user.create({
          data: {
            email: data.email,
            role: data.role,
            isActive: data.isActive,
          },
          select: {
            id: true,
            email: true,
            role: true,
            isActive: true,
            createdAt: true,
          },
        });

        await logAuditEvent(
          AuditAction.USER_CREATED,
          'User',
          user.id,
          {
            email: user.email,
            role: user.role,
            isActive: user.isActive,
          },
          currentUser.id
        );

        return NextResponse.json({ user }, { status: 201 });
      } catch (error) {
        console.error('[AdminAPI] Create user failed:', error);

        if (error instanceof z.ZodError) {
          return NextResponse.json(
            { error: 'Invalid request data', details: error.issues },
            { status: 400 }
          );
        }

        return NextResponse.json(
          { error: 'Failed to create user' },
          { status: 500 }
        );
      }
    },
  },
  UserRole.ADMIN
);

export { GET, POST };
