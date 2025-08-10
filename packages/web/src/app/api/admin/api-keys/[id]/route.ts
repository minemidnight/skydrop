import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';
import { getApiKeyStats } from '@/lib/api-keys';
import { z } from 'zod';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const updateKeySchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  partnerId: z.string().optional(),
  partnerEmail: z.string().email().optional(),
  rateLimitPerMinute: z.number().int().min(1).max(1000).optional(),
  rateLimitPerHour: z.number().int().min(1).max(10000).optional(),
  rateLimitPerDay: z.number().int().min(1).max(100000).optional(),
  allowedEndpoints: z.array(z.string()).optional(),
  notes: z.string().optional(),
  isActive: z.boolean().optional(),
  expiresAt: z.string().datetime().optional().nullable(),
});

// GET /api/admin/api-keys/[id] - Get API key details with stats
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const apiKey = await prisma.partnerApiKey.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        partnerId: true,
        partnerEmail: true,
        rateLimitPerMinute: true,
        rateLimitPerHour: true,
        rateLimitPerDay: true,
        totalRequests: true,
        lastUsedAt: true,
        isActive: true,
        allowedEndpoints: true,
        notes: true,
        createdAt: true,
        updatedAt: true,
        expiresAt: true,
      },
    });

    if (!apiKey) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 });
    }

    // Get detailed usage stats
    const stats = await getApiKeyStats(id, 30); // Last 30 days

    return NextResponse.json({
      apiKey,
      stats,
    });
  } catch (error) {
    console.error('Failed to fetch API key:', error);
    return NextResponse.json(
      { error: 'Failed to fetch API key' },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/api-keys/[id] - Update API key
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const data = updateKeySchema.parse(body);

    const updatedKey = await prisma.partnerApiKey.update({
      where: { id },
      data: {
        ...data,
        expiresAt:
          data.expiresAt === null
            ? null
            : data.expiresAt
              ? new Date(data.expiresAt)
              : undefined,
      },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        partnerId: true,
        partnerEmail: true,
        rateLimitPerMinute: true,
        rateLimitPerHour: true,
        rateLimitPerDay: true,
        totalRequests: true,
        lastUsedAt: true,
        isActive: true,
        allowedEndpoints: true,
        notes: true,
        createdAt: true,
        updatedAt: true,
        expiresAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      apiKey: updatedKey,
    });
  } catch (error) {
    console.error('Failed to update API key:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update API key' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/api-keys/[id] - Delete API key
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Check if the key exists
    const existingKey = await prisma.partnerApiKey.findUnique({
      where: { id },
      select: { id: true, name: true },
    });

    if (!existingKey) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 });
    }

    // Delete the API key and all related data (cascade)
    await prisma.partnerApiKey.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: `API key "${existingKey.name}" has been deleted`,
    });
  } catch (error) {
    console.error('Failed to delete API key:', error);
    return NextResponse.json(
      { error: 'Failed to delete API key' },
      { status: 500 }
    );
  }
}
