import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { isDatabaseUnavailable } from '@/lib/prisma-errors';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rideId } = await params;
  try {
    const messages = await prisma.message.findMany({
      where: { rideId },
      include: {
        sender: {
          select: { id: true, name: true, role: true, gender: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({ messages });
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return NextResponse.json({ offlineDemo: true, messages: [] });
    }
    console.error('Fetch messages error:', error);
    return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rideId } = await params;
  const token = request.cookies.get('vit-pool-token')?.value;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const payload = verifyToken(token);
  if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let content: string | undefined;
  try {
    const parsed = await request.json();
    content = typeof parsed?.content === 'string' ? parsed.content : undefined;
    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Message content is required' }, { status: 400 });
    }

    const message = await prisma.message.create({
      data: {
        rideId,
        senderId: payload.userId,
        content: content.trim(),
      },
      include: {
        sender: {
          select: { id: true, name: true, role: true, gender: true },
        },
      },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return NextResponse.json({
        offlineDemo: true,
        message: {
          id: `demo-message-${Date.now()}`,
          rideId,
          senderId: payload.userId,
          content: typeof content === 'string' ? content.trim() : '',
          createdAt: new Date().toISOString(),
        },
      }, { status: 201 });
    }
    console.error('Post message error:', error);
    return NextResponse.json({ error: 'Failed to post message' }, { status: 500 });
  }
}
