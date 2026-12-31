import { NextRequest, NextResponse } from 'next/server';
import type { Vehicle } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { PUNE_LOCALITIES } from '@/lib/constants';

const createRideSchema = z.object({
  vehicleId: z.string().optional(),
  vehicle: z.object({
    make: z.string().trim().min(1).max(40),
    model: z.string().trim().min(1).max(40),
    color: z.string().trim().min(1).max(30),
    plateNumber: z.string().trim().min(4).max(20).transform((value) => value.toUpperCase()),
    totalSeats: z.number().int().min(2).max(8),
  }).optional(),
  pickupLocality: z.string().trim().min(2).max(80),
  pickupLat: z.number().finite().min(-90).max(90).optional(),
  pickupLng: z.number().finite().min(-180).max(180).optional(),
  pickupAddress: z.string().trim().max(200).optional(),
  departureTime: z.string().datetime(),
  availableSeats: z.number().int().min(1).max(7),
  fuelContribution: z.number().finite().min(0).max(10000).optional(),
  femaleOnly: z.boolean().optional().default(false),
  notes: z.string().trim().max(500).optional(),
  distanceKm: z.number().finite().min(0).max(500).optional().default(0),
  gateSlot: z.string().trim().max(80).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const locality = searchParams.get('locality');
    const femaleOnly = searchParams.get('femaleOnly') === 'true';
    const vehicleType = searchParams.get('vehicleType');
    const date = searchParams.get('date');

    const where: Record<string, unknown> = {
      status: 'OPEN',
      availableSeats: { gt: 0 },
      departureTime: { gt: new Date() },
    };

    if (locality) where.pickupLocality = locality;
    if (femaleOnly) where.femaleOnly = true;
    if (vehicleType) where.vehicle = { type: vehicleType };
    if (date) {
      const d = new Date(date);
      const nextDay = new Date(d);
      nextDay.setDate(nextDay.getDate() + 1);
      where.departureTime = { gte: d, lt: nextDay };
    }

    const rides = await prisma.ride.findMany({
      where,
      include: {
        driver: { select: { id: true, name: true, email: true, gender: true, greenPoints: true } },
        vehicle: true,
        bookings: { where: { status: { in: ['PENDING', 'ACCEPTED'] } } },
      },
      orderBy: { departureTime: 'asc' },
    });

    return NextResponse.json({ rides });
  } catch (error) {
    console.error('Get rides error:', error);
    const now = Date.now();
    const demoRides = [
      {
        id: 'demo-kothrud',
        pickupLocality: 'Kothrud',
        pickupAddress: 'Kothrud, Pune',
        pickupLat: 18.5074,
        pickupLng: 73.8077,
        departureTime: new Date(now + 90 * 60 * 1000).toISOString(),
        availableSeats: 2,
        totalSeats: 4,
        fuelContribution: 0,
        femaleOnly: false,
        distanceKm: 7.2,
        gateSlot: 'Gate 1 · 8:45 AM',
        status: 'OPEN',
        vehicle: { type: 'CAR', make: 'Honda', model: 'City', color: 'Silver' },
        driver: { id: 'demo-aarav', name: 'Aarav Kulkarni', greenPoints: 240 },
      },
      {
        id: 'demo-baner',
        pickupLocality: 'Baner',
        pickupAddress: 'Baner, Pune',
        pickupLat: 18.56,
        pickupLng: 73.7904,
        departureTime: new Date(now + 105 * 60 * 1000).toISOString(),
        availableSeats: 3,
        totalSeats: 4,
        fuelContribution: 0,
        femaleOnly: true,
        distanceKm: 13.2,
        gateSlot: 'Gate 2 · 9:10 AM',
        status: 'OPEN',
        vehicle: { type: 'CAR', make: 'Maruti', model: 'Baleno', color: 'Blue' },
        driver: { id: 'demo-ananya', name: 'Ananya Deshmukh', greenPoints: 310 },
      },
      {
        id: 'demo-karve-nagar',
        pickupLocality: 'Karve Nagar',
        pickupAddress: 'Karve Nagar, Pune',
        pickupLat: 18.4927,
        pickupLng: 73.8302,
        departureTime: new Date(now + 120 * 60 * 1000).toISOString(),
        availableSeats: 1,
        totalSeats: 2,
        fuelContribution: 0,
        femaleOnly: false,
        distanceKm: 3.8,
        gateSlot: null,
        status: 'OPEN',
        vehicle: { type: 'BIKE', make: 'Honda', model: 'Activa', color: 'Grey' },
        driver: { id: 'demo-rohan', name: 'Rohan Mehta', greenPoints: 180 },
      },
    ];

    const fallbackParams = new URL(request.url).searchParams;
    const locality = fallbackParams.get('locality');
    const femaleOnly = fallbackParams.get('femaleOnly') === 'true';
    const vehicleType = fallbackParams.get('vehicleType');
    let filtered = demoRides;
    if (locality) filtered = filtered.filter((ride) => ride.pickupLocality.toLowerCase() === locality.toLowerCase());
    if (femaleOnly) filtered = filtered.filter((ride) => ride.femaleOnly);
    if (vehicleType) filtered = filtered.filter((ride) => ride.vehicle.type === vehicleType);

    return NextResponse.json({ rides: filtered, offlineDemo: true });
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('vit-pool-token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const parsed = createRideSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid ride details', details: parsed.error.flatten() }, { status: 400 });
    }
    const input = parsed.data;
    if (!input.vehicleId && !input.vehicle) {
      return NextResponse.json({ error: 'Vehicle details are required' }, { status: 400 });
    }
    if (!PUNE_LOCALITIES.some((item) => item.name.toLowerCase() === input.pickupLocality.toLowerCase())) {
      return NextResponse.json({ error: 'Choose a supported Pune pickup locality' }, { status: 400 });
    }
    const departureTime = new Date(input.departureTime);
    if (Number.isNaN(departureTime.getTime()) || departureTime <= new Date()) {
      return NextResponse.json({ error: 'Departure must be in the future' }, { status: 400 });
    }

    const ride = await prisma.$transaction(async (transaction) => {
      let vehicle: Vehicle | null;
      if (input.vehicleId) {
        vehicle = await transaction.vehicle.findFirst({ where: { id: input.vehicleId, userId: payload.userId } });
      } else if (input.vehicle) {
        vehicle = await transaction.vehicle.create({
          data: { ...input.vehicle, userId: payload.userId, type: 'CAR' },
        });
      } else {
        throw new Error('VEHICLE_NOT_FOUND');
      }
      if (!vehicle) throw new Error('VEHICLE_NOT_FOUND');
      if (input.availableSeats > vehicle.totalSeats - 1) throw new Error('TOO_MANY_SEATS');

      return transaction.ride.create({
        data: {
          driverId: payload.userId,
          vehicleId: vehicle.id,
          pickupLocality: input.pickupLocality,
          pickupLat: input.pickupLat ?? 18.5,
          pickupLng: input.pickupLng ?? 73.85,
          pickupAddress: input.pickupAddress ?? `${input.pickupLocality}, Pune`,
          departureTime,
          availableSeats: input.availableSeats,
          totalSeats: vehicle.totalSeats,
          fuelContribution: 0,
          femaleOnly: input.femaleOnly,
          notes: input.notes,
          distanceKm: input.distanceKm,
          gateSlot: input.gateSlot,
        },
        include: { driver: true, vehicle: true },
      });
    });

    return NextResponse.json({ ride }, { status: 201 });
  } catch (error) {
    console.error('Create ride error:', error);
    if (error instanceof Error && error.message === 'VEHICLE_NOT_FOUND') {
      return NextResponse.json({ error: 'Vehicle not found or does not belong to this account' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'TOO_MANY_SEATS') {
      return NextResponse.json({ error: 'Available seats must not exceed the vehicle capacity minus the driver seat' }, { status: 400 });
    }
    if (error instanceof Error && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'This vehicle is already registered to an account' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
