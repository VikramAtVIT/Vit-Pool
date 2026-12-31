import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';

export interface CabSharePassenger {
  name: string;
  phone?: string;
  email: string;
  clientId?: string;
}

export interface CabShareItem {
  id: string;
  creatorName: string;
  creatorEmail: string;
  creatorPhone?: string;
  clientId?: string;
  service: 'Uber' | 'Ola' | 'Auto' | 'Rapido' | 'InDrive' | 'Other';
  pickupPoint: string;
  destination: string;
  departureEstimate: string; // e.g. "In 10 mins" or ISO date
  availableSeats: number;
  totalSeats: number;
  totalFare?: number;
  estimatedFareSplit: number; // ₹ per person
  femaleOnly: boolean;
  message: string;
  passengers: CabSharePassenger[];
  status: 'ACTIVE' | 'FULL' | 'DEPARTED';
  createdAt: string;
  expiresAt: string;
}

// In-memory store for instant zero-latency broadcast sync across sessions
declare global {
  // eslint-disable-next-line no-var
  var __vitCabShares: CabShareItem[] | undefined;
}

const ALLOWED_SERVICES = ['Uber', 'Ola', 'Auto', 'Rapido', 'InDrive', 'Other'] as const;

if (!global.__vitCabShares) {
  const now = new Date();
  const expire1 = new Date(now.getTime() + 45 * 60 * 1000).toISOString();
  const expire2 = new Date(now.getTime() + 75 * 60 * 1000).toISOString();

  global.__vitCabShares = [
    {
      id: 'cab-1',
      creatorName: 'Rohan Deshpande',
      creatorEmail: 'rohan.d@vit.edu',
      creatorPhone: '9822012345',
      service: 'Uber',
      pickupPoint: 'VIT Main Gate, Bibwewadi',
      destination: 'Pune Railway Station',
      departureEstimate: 'Leaving in 8 mins',
      availableSeats: 2,
      totalSeats: 3,
      totalFare: 260,
      estimatedFareSplit: 65,
      femaleOnly: false,
      message: 'Booked Uber Premier to Pune Station platform 1. 2 seats open! Let us split the ₹260 fare.',
      passengers: [{ name: 'Aditya K.', email: 'aditya.k@vit.edu' }],
      status: 'ACTIVE',
      createdAt: now.toISOString(),
      expiresAt: expire1,
    },
    {
      id: 'cab-2',
      creatorName: 'Tanvi Shinde',
      creatorEmail: 'tanvi.s@vit.edu',
      creatorPhone: '9822098765',
      service: 'Ola',
      pickupPoint: 'VIT Gate 2 (Boat Club Rd)',
      destination: 'Pune Airport (Lohegaon)',
      departureEstimate: 'Leaving in 15 mins',
      availableSeats: 3,
      totalSeats: 3,
      totalFare: 440,
      estimatedFareSplit: 110,
      femaleOnly: true,
      message: 'Booked Ola Prime Sedan for 7:30 PM flight. Female students only please. Plenty of luggage room in boot.',
      passengers: [],
      status: 'ACTIVE',
      createdAt: now.toISOString(),
      expiresAt: expire2,
    },
    {
      id: 'cab-3',
      creatorName: 'Omkar Joshi',
      creatorEmail: 'omkar.j@vit.edu',
      creatorPhone: '9822033445',
      service: 'Auto',
      pickupPoint: 'Swargate Metro Station',
      destination: 'VIT Pune, Bibwewadi',
      departureEstimate: 'Leaving in 5 mins',
      availableSeats: 2,
      totalSeats: 2,
      totalFare: 75,
      estimatedFareSplit: 25,
      femaleOnly: false,
      message: 'Just got down at Swargate, taking an auto to college. Anyone waiting at Swargate can join for ₹25.',
      passengers: [],
      status: 'ACTIVE',
      createdAt: now.toISOString(),
      expiresAt: expire1,
    },
    {
      id: 'cab-4',
      creatorName: 'Neha Kulkarni',
      creatorEmail: 'neha.k@vit.edu',
      creatorPhone: '9822055667',
      service: 'Rapido',
      pickupPoint: 'Kothrud (Chandani Chowk)',
      destination: 'VIT Pune, Bibwewadi',
      departureEstimate: 'Leaving in 12 mins',
      availableSeats: 2,
      totalSeats: 3,
      totalFare: 180,
      estimatedFareSplit: 45,
      femaleOnly: true,
      message: 'Cab booked from Kothrud depot towards Bibwewadi campus. Joining? Split is ₹45 each.',
      passengers: [{ name: 'Riya P.', email: 'riya.p@vit.edu' }],
      status: 'ACTIVE',
      createdAt: now.toISOString(),
      expiresAt: expire2,
    },
  ];
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const destination = searchParams.get('destination')?.toLowerCase();
  const service = searchParams.get('service');
  const femaleOnly = searchParams.get('femaleOnly') === 'true';
  const query = searchParams.get('q')?.trim().toLowerCase();
  const sort = searchParams.get('sort') || 'soonest';

  let list = global.__vitCabShares || [];
  const now = new Date().getTime();

  // Filter out expired or departed cabs
  list = list.filter((cab) => new Date(cab.expiresAt).getTime() > now && cab.status !== 'DEPARTED');

  if (destination && destination !== 'all') {
    list = list.filter((cab) =>
      cab.destination.toLowerCase().includes(destination) ||
      cab.pickupPoint.toLowerCase().includes(destination)
    );
  }
  if (service && service.toLowerCase() !== 'all') {
    list = list.filter((cab) => cab.service.toLowerCase() === service.toLowerCase());
  }
  if (femaleOnly) {
    list = list.filter((cab) => cab.femaleOnly === true);
  }
  if (query) {
    list = list.filter((cab) =>
      `${cab.creatorName} ${cab.pickupPoint} ${cab.destination} ${cab.service} ${cab.message}`
        .toLowerCase()
        .includes(query)
    );
  }

  list = [...list];
  if (sort === 'cheapest') {
    list.sort((a, b) => a.estimatedFareSplit - b.estimatedFareSplit);
  } else if (sort === 'seats') {
    list.sort((a, b) => b.availableSeats - a.availableSeats);
  } else {
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  return NextResponse.json({ cabShares: list });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      service = 'Uber',
      pickupPoint,
      destination,
      departureEstimate,
      availableSeats = 2,
      totalFare,
      estimatedFareSplit = 50,
      femaleOnly = false,
      message = '',
      creatorName,
      creatorEmail,
      creatorPhone,
      clientId,
    } = body;

    if (!pickupPoint?.trim() || !destination?.trim()) {
      return NextResponse.json(
        { error: 'Pickup point and destination are required' },
        { status: 400 }
      );
    }

    const parsedSeats = Math.max(1, Math.min(6, Math.round(Number(availableSeats) || 2)));
    const parsedTotalFare = totalFare !== undefined && totalFare !== null && totalFare !== ''
      ? Math.max(0, Math.min(10000, Math.round(Number(totalFare) || 0)))
      : undefined;
    const parsedSplit = Math.max(
      0,
      Math.min(
        5000,
        Math.round(
          Number(estimatedFareSplit) >= 0 && Number.isFinite(Number(estimatedFareSplit))
            ? Number(estimatedFareSplit)
            : parsedTotalFare
            ? Math.ceil(parsedTotalFare / (parsedSeats + 1))
            : 50
        )
      )
    );
    const validService = ALLOWED_SERVICES.includes(service) ? service : 'Other';

    // Attempt to extract authenticated user if available
    let userEmail = creatorEmail?.trim() || 'student@vit.edu';
    let userName = creatorName?.trim() || 'VIT Student';
    let userPhone = creatorPhone?.trim() || '';

    const token = request.cookies.get('vit-pool-token')?.value;
    if (token) {
      const payload = verifyToken(token);
      if (payload) {
        try {
          const dbUser = await prisma.user.findUnique({ where: { id: payload.userId } });
          if (dbUser) {
            userEmail = dbUser.email;
            userName = dbUser.name;
            userPhone = dbUser.phone || userPhone;
          }
        } catch {
          // Fall back to token payload when Postgres is offline
          userEmail = payload.email || userEmail;
        }
      }
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();

    const newCabShare: CabShareItem = {
      id: `cab-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      creatorName: userName,
      creatorEmail: userEmail,
      creatorPhone: userPhone || undefined,
      clientId: typeof clientId === 'string' && clientId.trim() ? clientId.trim().slice(0, 80) : undefined,
      service: validService,
      pickupPoint: pickupPoint.trim(),
      destination: destination.trim(),
      departureEstimate: departureEstimate || 'Leaving shortly (in ~10 mins)',
      availableSeats: parsedSeats,
      totalSeats: parsedSeats,
      totalFare: parsedTotalFare,
      estimatedFareSplit: parsedSplit,
      femaleOnly: Boolean(femaleOnly),
      message:
        message.trim() ||
        `Booked ${validService} from ${pickupPoint.trim()} to ${destination.trim()}. Carpool and split fare!`,
      passengers: [],
      status: 'ACTIVE',
      createdAt: now.toISOString(),
      expiresAt,
    };

    if (!global.__vitCabShares) global.__vitCabShares = [];
    global.__vitCabShares.unshift(newCabShare);

    return NextResponse.json({ cabShare: newCabShare, success: true }, { status: 201 });
  } catch (error) {
    console.error('Cab share creation error:', error);
    return NextResponse.json({ error: 'Failed to create cab share broadcast' }, { status: 500 });
  }
}
