import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, signToken, isVITEmail } from '@/lib/auth';
import { isDatabaseUnavailable } from '@/lib/prisma-errors';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, name, role, gender, phone } = body;

    if (!email || !password || !name) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!isVITEmail(email)) {
      return NextResponse.json(
        { error: 'Only @vit.edu email addresses are allowed' },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
    }

    const hashedPassword = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        role: role || 'RIDER',
        gender: gender || 'PREFER_NOT_TO_SAY',
        phone: phone || null,
      },
    });

    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        gender: user.gender,
        greenPoints: user.greenPoints,
        co2Saved: user.co2Saved,
      },
      token,
    });

    response.cookies.set('vit-pool-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error) {
    console.error('Register error:', error);
    if (isDatabaseUnavailable(error)) {
      const body = await request.json().catch(() => ({}));
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const name = typeof body.name === 'string' ? body.name.trim() : '';

      if (!name || !email || !password) {
        return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
      }
      if (!isVITEmail(email)) {
        return NextResponse.json({ error: 'Only @vit.edu email addresses are allowed' }, { status: 400 });
      }
      if (password.length < 6) {
        return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
      }

      const safeId = `offline-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const token = signToken({
        userId: safeId,
        email,
        role: typeof body.role === 'string' ? body.role : 'RIDER',
      });
      const response = NextResponse.json({
        user: {
          id: safeId,
          email,
          name,
          role: typeof body.role === 'string' ? body.role : 'RIDER',
          gender: typeof body.gender === 'string' ? body.gender : 'PREFER_NOT_TO_SAY',
          greenPoints: 0,
          co2Saved: 0,
        },
        token,
        offlineDemo: true,
      });
      response.cookies.set('vit-pool-token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7,
      });
      return response;
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
