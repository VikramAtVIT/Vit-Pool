import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { isDatabaseUnavailable } from '@/lib/prisma-errors';

function getDemoRide(id: string) {
  const now = Date.now();
  return {
    id,
    driverId: 'demo-user-rahul',
    vehicleId: 'demo-vehicle-1',
    pickupLocality: 'Kothrud',
    pickupLat: 18.5074,
    pickupLng: 73.8077,
    pickupAddress: 'Kothrud, Pune',
    destinationName: 'VIT Pune, Bibwewadi',
    destinationLat: 18.4635,
    destinationLng: 73.8606,
    departureTime: new Date(now + 90 * 60 * 1000),
    availableSeats: 2,
    totalSeats: 4,
    fuelContribution: 0,
    femaleOnly: false,
    notes: null,
    status: 'OPEN',
    distanceKm: 7.2,
    gateSlot: 'Gate 1 · 8:45 AM',
    seedKey: null,
    createdAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString(),
    driver: { id: 'demo-aarav', name: 'Aarav Kulkarni', email: 'aarav.k@vit.edu', gender: 'MALE', greenPoints: 240, phone: null },
    vehicle: { type: 'CAR', make: 'Honda', model: 'City', color: 'Silver' },
    bookings: [],
    messages: [],
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const ride = await prisma.ride.findUnique({
      where: { id },
      include: {
        driver: { select: { id: true, name: true, email: true, gender: true, greenPoints: true, phone: true } },
        vehicle: true,
        bookings: {
          include: { rider: { select: { id: true, name: true, email: true, gender: true, phone: true } } },
        },
        messages: {
          include: { sender: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ride) return NextResponse.json({ error: 'Ride not found' }, { status: 404 });
    return NextResponse.json({ ride });
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return NextResponse.json({ offlineDemo: true, ride: getDemoRide(id) });
    }
    console.error('Get ride error:', error);
    return NextResponse.json({ error: 'Could not load ride' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const token = request.cookies.get('vit-pool-token')?.value;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const payload = verifyToken(token);
  if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { status } = body;

  try {
    const ride = await prisma.ride.findUnique({ where: { id } });
    if (!ride) return NextResponse.json({ error: 'Ride not found' }, { status: 404 });
    if (ride.driverId !== payload.userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const updated = await prisma.ride.update({
      where: { id },
      data: { status },
    });

    // If ride is completed, automatically mark accepted bookings as completed and update CO2/points
    if (status === 'COMPLETED') {
      const acceptedBookings = await prisma.booking.findMany({
        where: { rideId: id, status: 'ACCEPTED' },
      });

      const co2PerRider = (ride.distanceKm || 10) * 0.21;
      for (const b of acceptedBookings) {
        await prisma.booking.update({
          where: { id: b.id },
          data: { status: 'COMPLETED' },
        });
        await prisma.user.update({
          where: { id: b.riderId },
          data: {
            greenPoints: { increment: 10 },
            co2Saved: { increment: co2PerRider },
          },
        });
      }

      // Award driver points as well
      await prisma.user.update({
        where: { id: ride.driverId },
        data: {
          greenPoints: { increment: 15 * acceptedBookings.length },
          co2Saved: { increment: co2PerRider * acceptedBookings.length },
        },
      });
    }

    return NextResponse.json({ ride: updated });
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      const demo = getDemoRide(id);
      demo.status = status;
      return NextResponse.json({ ride: demo, offlineDemo: true });
    }
    console.error('Update ride error:', error);
    return NextResponse.json({ error: 'Could not update ride' }, { status: 500 });
  }
}
