import { NextResponse } from 'next/server';
import { prisma } from '@/server/db';

export async function GET() {
  try {
    const countries = await prisma.dropzone.findMany({
      select: { country: true },
      distinct: ['country'],
      orderBy: { country: 'asc' },
    });
    return NextResponse.json(
      { countries: countries.map(c => c.country) },
      {
        headers: {
          'Cache-Control':
            'public, s-maxage=86400, stale-while-revalidate=604800',
        },
      }
    );
  } catch (e) {
    return NextResponse.json({ countries: [] }, { status: 200 });
  }
}
