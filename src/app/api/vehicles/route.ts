import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { isDatabaseUnavailable } from '@/lib/prisma-errors';

export async function GET(request: NextRequest) {
  const token = request.cookies.get('vit-pool-token')?.value;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const payload = verifyToken(token);
  if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const vehicles = await prisma.vehicle.findMany({
      where: { userId: payload.userId },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ vehicles });
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return NextResponse.json({
        offlineDemo: true,
        vehicles: [{
          id: 'demo-vehicle-1',
          userId: payload.userId,
          type: 'CAR',
          make: 'Honda',
          model: 'City',
          color: 'Silver',
          plateNumber: 'MH12AB1234',
          totalSeats: 4,
          createdAt: new Date().toISOString(),
        }],
      });
    }
    console.error('Get vehicles error:', error);
    return NextResponse.json({ error: 'Could not load vehicles' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get('vit-pool-token')?.value;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const payload = verifyToken(token);
  if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { type, make, model, color, plateNumber, totalSeats } = body;

  if (!type || !make || !model || !color || !plateNumber || !totalSeats) {
    return NextResponse.json({ error: 'All vehicle fields are required' }, { status: 400 });
  }

  try {
    const vehicle = await prisma.vehicle.create({
      data: {
        userId: payload.userId,
        type,
        make,
        model,
        color,
        plateNumber: plateNumber.toUpperCase(),
        totalSeats: parseInt(totalSeats),
      },
    });
    return NextResponse.json({ vehicle }, { status: 201 });
  } catch (error: unknown) {
    if ((error as { code?: string }).code === 'P2002') {
      return NextResponse.json({ error: 'Plate number already registered' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Failed to add vehicle' }, { status: 500 });
  }
}
