import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true, name: true, email: true,
        greenPoints: true, co2Saved: true,
      },
      orderBy: { greenPoints: 'desc' },
      take: 20,
    });

    return NextResponse.json({ leaderboard: users });
  } catch (error) {
    console.error('Leaderboard fetch error:', error);
    return NextResponse.json({
      offlineDemo: true,
      leaderboard: [
        { id: 'demo-user-rahul', name: 'Rahul Sharma', email: 'rahul.sharma@vit.edu', greenPoints: 420, co2Saved: 120.5 },
        { id: 'demo-aarav', name: 'Aarav Kulkarni', email: 'aarav.k@vit.edu', greenPoints: 310, co2Saved: 96.2 },
        { id: 'demo-ananya', name: 'Ananya Deshmukh', email: 'ananya.d@vit.edu', greenPoints: 305, co2Saved: 88.7 },
        { id: 'demo-siddharth', name: 'Siddharth Rao', email: 'siddharth.r@vit.edu', greenPoints: 190, co2Saved: 41.3 },
      ],
    });
  }
}
