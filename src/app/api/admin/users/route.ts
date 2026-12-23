import { NextResponse } from 'next/server';
import { getAdminDashboardData, requireAdminSession } from '@/lib/admin';

export async function GET() {
  const adminSession = await requireAdminSession();
  if (!adminSession) {
    return new NextResponse(null, { status: 404 });
  }

  const data = await getAdminDashboardData();
  return NextResponse.json(data, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
