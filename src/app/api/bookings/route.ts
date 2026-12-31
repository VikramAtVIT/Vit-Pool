import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { CO2_PER_KM_PER_SEAT, GREEN_POINTS_PER_RIDE } from '@/lib/constants';
import { isDatabaseUnavailable } from '@/lib/prisma-errors';

const createBookingSchema = z.object({
  rideId: z.string().min(1),
  seatsBooked: z.number().int().min(1).max(7).default(1),
});

const updateBookingSchema = z.object({
  bookingId: z.string().min(1),
  status: z.enum(['ACCEPTED', 'REJECTED', 'CANCELLED', 'COMPLETED']),
});

export async function GET(request: NextRequest) {
  const token = request.cookies.get('vit-pool-token')?.value;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const payload = verifyToken(token);
  if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const bookings = await prisma.booking.findMany({
      where: { riderId: payload.userId },
      include: {
        ride: {
          include: {
            driver: { select: { id: true, name: true, email: true } },
            vehicle: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ bookings });
  } catch (error) {
    console.error('Get bookings error:', error);
    if (payload.userId === 'demo-user-rahul') {
      const now = Date.now();
      return NextResponse.json({
        offlineDemo: true,
        bookings: [{
          id: 'demo-booking-kothrud',
          status: 'PENDING',
          seatsBooked: 1,
          createdAt: new Date(now).toISOString(),
          ride: {
            id: 'demo-kothrud',
            pickupLocality: 'Kothrud',
            departureTime: new Date(now + 90 * 60 * 1000).toISOString(),
            fuelContribution: 0,
            femaleOnly: false,
            vehicle: { type: 'CAR', make: 'Honda', model: 'City' },
            driver: { name: 'Aarav Kulkarni' },
          },
        }],
      });
    }
    return NextResponse.json({ bookings: [] });
  }
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get('vit-pool-token')?.value;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const payload = verifyToken(token);
  if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = createBookingSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid booking details', details: parsed.error.flatten() }, { status: 400 });
  }
  const { rideId, seatsBooked } = parsed.data;

  try {
    const ride = await prisma.ride.findUnique({
      where: { id: rideId },
      include: { driver: true },
    });

    if (!ride) return NextResponse.json({ error: 'Ride not found' }, { status: 404 });
    if (ride.status !== 'OPEN') return NextResponse.json({ error: 'Ride is not open' }, { status: 400 });
    if (ride.availableSeats < seatsBooked) return NextResponse.json({ error: 'Not enough seats' }, { status: 400 });
    if (ride.driverId === payload.userId) return NextResponse.json({ error: 'Cannot book own ride' }, { status: 400 });

    // Female-only check
    if (ride.femaleOnly) {
      const user = await prisma.user.findUnique({ where: { id: payload.userId } });
      if (user?.gender !== 'FEMALE') {
        return NextResponse.json({ error: 'This is a female-only pool' }, { status: 403 });
      }
    }

    const existing = await prisma.booking.findUnique({
      where: { riderId_rideId: { riderId: payload.userId, rideId } },
    });
    if (existing) return NextResponse.json({ error: 'Already booked this ride' }, { status: 409 });
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return NextResponse.json({
        offlineDemo: true,
        booking: {
          id: `demo-booking-${Date.now()}`,
          status: 'PENDING',
          seatsBooked,
          createdAt: new Date().toISOString(),
          ride: { id: rideId, pickupLocality: 'Kothrud', departureTime: '08:15' },
        },
      }, { status: 201 });
    }
    console.error('Create booking precheck error:', error);
    return NextResponse.json({ error: 'Could not create booking' }, { status: 500 });
  }

  try {
    const booking = await prisma.booking.create({
      data: { riderId: payload.userId, rideId, seatsBooked, status: 'PENDING' },
      include: { ride: { include: { driver: true, vehicle: true } } },
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    console.error('Create booking error:', error);
    if (error instanceof Error && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'Already booked this ride' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Could not create booking' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const token = request.cookies.get('vit-pool-token')?.value;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const payload = verifyToken(token);
  if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = updateBookingSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid booking update', details: parsed.error.flatten() }, { status: 400 });
  }
  const { bookingId, status } = parsed.data;

  try {
    const updated = await prisma.$transaction(async (transaction) => {
      const booking = await transaction.booking.findUnique({
        where: { id: bookingId },
        include: { ride: true },
      });
      if (!booking) throw new Error('BOOKING_NOT_FOUND');

      const isDriver = booking.ride.driverId === payload.userId;
      const isRider = booking.riderId === payload.userId;
      if (!isDriver && !isRider) throw new Error('FORBIDDEN');
      if ((status === 'ACCEPTED' || status === 'REJECTED' || status === 'COMPLETED') && !isDriver) {
        throw new Error('FORBIDDEN');
      }
      if (status === 'CANCELLED' && !isRider) throw new Error('FORBIDDEN');

      if (status === 'ACCEPTED') {
        if (booking.status !== 'PENDING') throw new Error('INVALID_TRANSITION');
        const seatUpdate = await transaction.ride.updateMany({
          where: { id: booking.rideId, status: 'OPEN', availableSeats: { gte: booking.seatsBooked } },
          data: { availableSeats: { decrement: booking.seatsBooked } },
        });
        if (!seatUpdate.count) throw new Error('NO_SEATS');
      } else if (status === 'REJECTED') {
        if (booking.status !== 'PENDING') throw new Error('INVALID_TRANSITION');
      } else if (status === 'CANCELLED') {
        if (booking.status !== 'PENDING' && booking.status !== 'ACCEPTED') throw new Error('INVALID_TRANSITION');
        if (booking.status === 'ACCEPTED') {
          await transaction.ride.update({
            where: { id: booking.rideId },
            data: { availableSeats: { increment: booking.seatsBooked } },
          });
        }
      } else if (booking.status !== 'ACCEPTED') {
        throw new Error('INVALID_TRANSITION');
      }

      const result = await transaction.booking.update({
        where: { id: bookingId },
        data: { status },
      });

      if (status === 'COMPLETED') {
        const co2 = booking.ride.distanceKm * CO2_PER_KM_PER_SEAT;
        await transaction.user.update({
          where: { id: booking.riderId },
          data: {
            greenPoints: { increment: GREEN_POINTS_PER_RIDE },
            co2Saved: { increment: co2 },
          },
        });
      }
      return result;
    });

    return NextResponse.json({ booking: updated });
  } catch (error) {
    if (error instanceof Error) {
      const responses: Record<string, { error: string; status: number }> = {
        BOOKING_NOT_FOUND: { error: 'Booking not found', status: 404 },
        FORBIDDEN: { error: 'Forbidden', status: 403 },
        INVALID_TRANSITION: { error: 'This booking status transition is not allowed', status: 409 },
        NO_SEATS: { error: 'This ride no longer has enough seats', status: 409 },
      };
      if (responses[error.message]) {
        return NextResponse.json({ error: responses[error.message].error }, { status: responses[error.message].status });
      }
    }
    console.error('Update booking error:', error);
    return NextResponse.json({ error: 'Could not update booking' }, { status: 500 });
  }
}
