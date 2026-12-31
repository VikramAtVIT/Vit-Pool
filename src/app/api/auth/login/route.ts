import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { comparePassword, signToken } from '@/lib/auth';
import { isDatabaseUnavailable } from '@/lib/prisma-errors';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { email, password } = body;

  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const demoEmail = 'rahul.sharma@vit.edu';

  if (normalizedEmail === demoEmail && password === 'password123') {
    const token = signToken({
      userId: 'demo-user-rahul',
      email: demoEmail,
      role: 'BOTH',
    });
    const response = NextResponse.json({
      user: {
        id: 'demo-user-rahul',
        email: demoEmail,
        name: 'Rahul Sharma',
        role: 'BOTH',
        gender: 'PREFER_NOT_TO_SAY',
        greenPoints: 120,
        co2Saved: 18.4,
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

  try {

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const valid = await comparePassword(password, user.password);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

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
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    if (isDatabaseUnavailable(error)) {
      const body = await request.json().catch(() => ({}));
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';

      const demoEmail = 'rahul.sharma@vit.edu';
      const demoPassword = 'password123';

      if (email === demoEmail && password === demoPassword) {
        const token = signToken({
          userId: 'demo-user-rahul',
          email: demoEmail,
          role: 'BOTH',
        });
        const response = NextResponse.json({
          user: {
            id: 'demo-user-rahul',
            email: demoEmail,
            name: 'Rahul Sharma',
            role: 'BOTH',
            gender: 'PREFER_NOT_TO_SAY',
            greenPoints: 120,
            co2Saved: 18.4,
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

      return NextResponse.json(
        { error: 'Database offline. Use demo: rahul.sharma@vit.edu / password123, or start PostgreSQL.' },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
