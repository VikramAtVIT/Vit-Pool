import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import type { CabShareItem } from '../route';

declare global {
  // eslint-disable-next-line no-var
  var __vitCabShares: CabShareItem[] | undefined;
}

function canManageBroadcast(request: NextRequest, cab: CabShareItem, clientId?: string) {
  if (clientId && cab.clientId && clientId === cab.clientId) return true;
  const token = request.cookies.get('vit-pool-token')?.value;
  if (token) {
    const payload = verifyToken(token);
    if (payload?.email && payload.email.toLowerCase() === cab.creatorEmail.toLowerCase()) {
      return true;
    }
  }
  return false;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const list = global.__vitCabShares || [];
  const cab = list.find((c) => c.id === id);

  if (!cab) {
    return NextResponse.json({ error: 'Cab share broadcast not found' }, { status: 404 });
  }

  let body: { action?: 'leave' | 'depart'; clientId?: string; email?: string } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  if (body.action === 'leave') {
    const token = request.cookies.get('vit-pool-token')?.value;
    const tokenEmail = token ? verifyToken(token)?.email : undefined;
    const targetClientId = body.clientId?.trim();
    const targetEmail = tokenEmail || body.email?.trim() || 'student@vit.edu';

    const idx = cab.passengers.findIndex((p) =>
      targetClientId && p.clientId ? p.clientId === targetClientId : p.email === targetEmail
    );
    if (idx === -1) {
      return NextResponse.json({ error: 'You are not listed on this cab share' }, { status: 404 });
    }

    cab.passengers.splice(idx, 1);
    cab.availableSeats = Math.min(cab.totalSeats, cab.availableSeats + 1);
    if (cab.status === 'FULL' && cab.availableSeats > 0) {
      cab.status = 'ACTIVE';
    }

    return NextResponse.json({ success: true, message: 'You left this cab share.', cab });
  }

  if (body.action === 'depart') {
    if (!canManageBroadcast(request, cab, body.clientId)) {
      return NextResponse.json({ error: 'Only the broadcast creator can mark it as departed' }, { status: 403 });
    }
    cab.status = 'DEPARTED';
    return NextResponse.json({ success: true, message: 'Cab marked as departed.', cab });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const list = global.__vitCabShares || [];
  const index = list.findIndex((c) => c.id === id);

  if (index === -1) {
    return NextResponse.json({ error: 'Cab share broadcast not found' }, { status: 404 });
  }

  const clientId = new URL(request.url).searchParams.get('clientId') || undefined;
  if (!canManageBroadcast(request, list[index], clientId)) {
    return NextResponse.json({ error: 'Only the broadcast creator can remove it' }, { status: 403 });
  }

  list.splice(index, 1);
  return NextResponse.json({ success: true, message: 'Cab share broadcast removed.' });
}
