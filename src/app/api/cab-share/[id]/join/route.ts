import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import type { CabShareItem } from '../../route';

declare global {
  // eslint-disable-next-line no-var
  var __vitCabShares: CabShareItem[] | undefined;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const list = global.__vitCabShares || [];
  const cab = list.find((c) => c.id === id);

  if (!cab) {
    return NextResponse.json({ error: 'Cab share broadcast not found or has expired' }, { status: 404 });
  }

  if (new Date(cab.expiresAt).getTime() <= Date.now()) {
    return NextResponse.json({ error: 'This cab share broadcast has expired' }, { status: 410 });
  }

  if (cab.availableSeats <= 0 || cab.status !== 'ACTIVE') {
    return NextResponse.json({ error: 'This cab share is already full or departed' }, { status: 400 });
  }

  let body: { name?: string; email?: string; phone?: string; clientId?: string } = {};
  try {
    body = await request.json();
  } catch {
    // Allow empty POST body for backwards compatibility
  }

  let riderName = body.name?.trim() || 'VIT Student';
  let riderEmail = body.email?.trim() || 'student@vit.edu';
  let riderPhone = body.phone?.trim() || '';
  let riderGender = 'PREFER_NOT_TO_SAY';
  const riderClientId = typeof body.clientId === 'string' && body.clientId.trim() ? body.clientId.trim().slice(0, 80) : undefined;

  const token = request.cookies.get('vit-pool-token')?.value;
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      try {
        const u = await prisma.user.findUnique({ where: { id: payload.userId } });
        if (u) {
          riderName = u.name;
          riderEmail = u.email;
          riderPhone = u.phone || riderPhone;
          riderGender = u.gender;
        }
      } catch {
        riderEmail = payload.email || riderEmail;
      }
    }
  }

  // Check female-only restriction
  if (cab.femaleOnly && riderGender === 'MALE') {
    return NextResponse.json(
      { error: 'This is a female-only cab pool. Only female VIT members can join.' },
      { status: 403 }
    );
  }

  // Check if already joined (by clientId when provided, otherwise email)
  const alreadyJoined = cab.passengers.some((p) =>
    riderClientId && p.clientId ? p.clientId === riderClientId : p.email === riderEmail
  );
  if (alreadyJoined) {
    return NextResponse.json({
      message: 'You are already confirmed on this cab share!',
      cab,
    });
  }

  cab.availableSeats -= 1;
  cab.passengers.push({
    name: riderName,
    email: riderEmail,
    phone: riderPhone || undefined,
    clientId: riderClientId,
  });

  if (cab.availableSeats <= 0) {
    cab.status = 'FULL';
  }

  return NextResponse.json({
    success: true,
    message: `You've joined ${cab.creatorName}'s ${cab.service}! Meet at ${cab.pickupPoint}.`,
    cab,
  });
}
