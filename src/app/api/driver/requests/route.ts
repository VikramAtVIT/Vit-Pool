import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// Driver sees all bookings for their rides
export async function GET(request: NextRequest) {
  const token = request.cookies.get('vit-pool-token')?.value;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const payload = verifyToken(token);
  if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const rideId = searchParams.get('rideId');

  try {
    const bookings = await prisma.booking.findMany({
      where: {
        rideId: rideId || undefined,
        ride: { driverId: payload.userId },
      },
      include: {
        rider: { select: { id: true, name: true, email: true, gender: true, greenPoints: true } },
        ride: { select: { id: true, pickupLocality: true, departureTime: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ bookings });
  } catch (error) {
    console.error('Get driver requests error:', error);
    if (payload.userId === 'demo-user-rahul') {
      const now = Date.now();
      return NextResponse.json({
        offlineDemo: true,
        bookings: [{
          id: 'demo-request-siddharth',
          seatsBooked: 1,
          status: 'PENDING',
          rider: {
            id: 'demo-rider-siddharth',
            name: 'Siddharth Rao',
            email: 'siddharth.r@vit.edu',
            gender: 'MALE',
            greenPoints: 90,
          },
          ride: {
            id: 'demo-offer-kothrud',
            pickupLocality: 'Kothrud',
            departureTime: new Date(now + 100 * 60 * 1000).toISOString(),
          },
        }],
      });
    }
    return NextResponse.json({ bookings: [] });
  }
}
