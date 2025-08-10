import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/admin/api-keys/[id]/logs - Get usage logs for an API key
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);

    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = Math.min(
      parseInt(searchParams.get('limit') || '50', 10),
      100
    );
    const offset = (page - 1) * limit;

    const endpoint = searchParams.get('endpoint');
    const method = searchParams.get('method');
    const status = searchParams.get('status'); // success, error, or all
    const days = parseInt(searchParams.get('days') || '7', 10);

    // Validate API key exists
    const apiKey = await prisma.partnerApiKey.findUnique({
      where: { id },
      select: { id: true, name: true },
    });

    if (!apiKey) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 });
    }

    // Build where clause
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const where = {
      apiKeyId: id,
      createdAt: { gte: startDate },
      ...(endpoint && { endpoint: { contains: endpoint } }),
      ...(method && { method }),
      ...(status === 'success' && { responseCode: { lt: 400 } }),
      ...(status === 'error' && { responseCode: { gte: 400 } }),
    };

    const [logs, totalCount] = await Promise.all([
      prisma.apiKeyUsageLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        select: {
          id: true,
          endpoint: true,
          method: true,
          userAgent: true,
          ipAddress: true,
          responseCode: true,
          responseTime: true,
          requestSize: true,
          responseSize: true,
          errorMessage: true,
          createdAt: true,
        },
      }),
      prisma.apiKeyUsageLog.count({ where }),
    ]);

    const totalPages = Math.ceil(totalCount / limit);

    // Get summary stats for the filtered period
    const [totalRequests, avgResponseTime, errorCount] = await Promise.all([
      prisma.apiKeyUsageLog.count({
        where: { apiKeyId: id, createdAt: { gte: startDate } },
      }),
      prisma.apiKeyUsageLog.aggregate({
        where: {
          apiKeyId: id,
          createdAt: { gte: startDate },
          responseTime: { not: null },
        },
        _avg: { responseTime: true },
      }),
      prisma.apiKeyUsageLog.count({
        where: {
          apiKeyId: id,
          createdAt: { gte: startDate },
          responseCode: { gte: 400 },
        },
      }),
    ]);

    return NextResponse.json({
      logs,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      summary: {
        periodDays: days,
        totalRequests,
        avgResponseTime: avgResponseTime._avg.responseTime
          ? Math.round(avgResponseTime._avg.responseTime)
          : null,
        errorCount,
        errorRate:
          totalRequests > 0
            ? Math.round((errorCount / totalRequests) * 100)
            : 0,
      },
      apiKey: {
        id: apiKey.id,
        name: apiKey.name,
      },
    });
  } catch (error) {
    console.error('Failed to fetch API key logs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch API key logs' },
      { status: 500 }
    );
  }
}
