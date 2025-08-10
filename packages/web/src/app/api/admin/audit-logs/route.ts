/**
 * Admin API for audit logs
 * Provides read-only access to system audit trail
 */

import { NextRequest, NextResponse } from 'next/server';
import { UserRole, AuditAction } from '@prisma/client';
import { prisma } from '@/server/db';
import { createAdminApiHandler } from '@/lib/admin-middleware';
import { logAuditEvent } from '@/lib/rbac';
import { z } from 'zod';

// Validation schemas
const querySchema = z.object({
  page: z
    .string()
    .default('1')
    .transform(v => parseInt(v, 10)),
  limit: z
    .string()
    .default('50')
    .transform(v => Math.min(parseInt(v, 10), 100)),
  action: z.nativeEnum(AuditAction).optional(),
  resourceType: z.string().optional(),
  userId: z.string().optional(),
  success: z
    .string()
    .transform(v => v === 'true')
    .optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});

const { GET } = createAdminApiHandler(
  {
    // Get audit logs
    async GET(req: NextRequest, { user: currentUser }) {
      try {
        const { searchParams } = new URL(req.url);
        const query = querySchema.parse({
          page: searchParams.get('page') || '1',
          limit: searchParams.get('limit') || '50',
          action: searchParams.get('action') || undefined,
          resourceType: searchParams.get('resourceType') || undefined,
          userId: searchParams.get('userId') || undefined,
          success: searchParams.get('success') || undefined,
          dateFrom: searchParams.get('dateFrom') || undefined,
          dateTo: searchParams.get('dateTo') || undefined,
        });

        const {
          page,
          limit,
          action,
          resourceType,
          userId,
          success,
          dateFrom,
          dateTo,
        } = query;
        const skip = (page - 1) * limit;

        // Build where clause
        const where: {
          action?: AuditAction;
          resourceType?: string;
          userId?: string;
          success?: boolean;
          createdAt?: { gte?: Date; lte?: Date };
        } = {};

        if (action !== undefined) {
          where.action = action;
        }

        if (resourceType) {
          where.resourceType = resourceType;
        }

        if (userId) {
          where.userId = userId;
        }

        if (success !== undefined) {
          where.success = success;
        }

        if (dateFrom || dateTo) {
          where.createdAt = {};
          if (dateFrom) {
            where.createdAt.gte = new Date(dateFrom);
          }
          if (dateTo) {
            where.createdAt.lte = new Date(dateTo);
          }
        }

        const [logs, total] = await Promise.all([
          prisma.auditLog.findMany({
            where,
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  role: true,
                },
              },
            },
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit,
          }),
          prisma.auditLog.count({ where }),
        ]);

        // Get summary statistics
        const stats = await prisma.auditLog.groupBy({
          by: ['action', 'success'],
          _count: {
            action: true,
          },
          where: {
            ...where,
            createdAt: {
              gte: dateFrom
                ? new Date(dateFrom)
                : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
              lte: dateTo ? new Date(dateTo) : new Date(),
            },
          },
        });

        const totalPages = Math.ceil(total / limit);

        await logAuditEvent(
          AuditAction.SYSTEM_SETTINGS_CHANGED, // Using as "audit logs viewed"
          'AuditLog',
          undefined,
          {
            action: 'view_logs',
            query,
            total,
          },
          currentUser.id
        );

        return NextResponse.json({
          logs,
          stats: stats.map(stat => ({
            action: stat.action,
            success: stat.success,
            count: stat._count.action,
          })),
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
        console.error('[AdminAPI] Get audit logs failed:', error);

        if (error instanceof z.ZodError) {
          return NextResponse.json(
            { error: 'Invalid request data', details: error.issues },
            { status: 400 }
          );
        }

        return NextResponse.json(
          { error: 'Failed to fetch audit logs' },
          { status: 500 }
        );
      }
    },
  },
  UserRole.ADMIN
);

export { GET };
