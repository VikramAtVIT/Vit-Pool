import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { isDatabaseUnavailable } from '@/lib/prisma-errors';

export async function GET(request: NextRequest) {
  const token = request.cookies.get('vit-pool-token')?.value;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const payload = verifyToken(token);
  if (!payload) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });

  if (payload.userId === 'demo-user-rahul') {
    return NextResponse.json({
      user: {
        id: 'demo-user-rahul',
        email: 'rahul.sharma@vit.edu',
        name: 'Rahul Sharma',
        role: 'BOTH',
        gender: 'PREFER_NOT_TO_SAY',
        greenPoints: 120,
        co2Saved: 18.4,
        phone: null,
      },
      offlineDemo: true,
    });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, name: true, role: true, gender: true, greenPoints: true, co2Saved: true, phone: true },
    });

    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    return NextResponse.json({ user });
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return NextResponse.json({
        offlineDemo: true,
        user: {
          id: payload.userId,
          email: payload.email,
          name: payload.email?.split('@')[0] || 'VIT Student',
          role: payload.role,
          gender: 'PREFER_NOT_TO_SAY',
          greenPoints: 0,
          co2Saved: 0,
          phone: null,
        },
      });
    }
    console.error('Get current user error:', error);
    return NextResponse.json({ error: 'Could not load user' }, { status: 500 });
  }
}
