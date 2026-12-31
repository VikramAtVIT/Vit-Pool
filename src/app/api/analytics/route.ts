import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [pilotDays, ridesOffered, completedBookings, totalBookings] = await Promise.all([
      prisma.pilotMetric.findMany({ orderBy: { date: "desc" }, take: 30 }),
      prisma.ride.count({ where: { status: { not: "CANCELLED" } } }),
      prisma.booking.count({ where: { status: "COMPLETED" } }),
      prisma.booking.count({ where: { status: { in: ["PENDING", "ACCEPTED", "COMPLETED"] } } }),
    ]);
    const latest = pilotDays[0];
    const seatFillRate = pilotDays.length
      ? pilotDays.reduce((sum, day) => sum + day.seatFillRate, 0) / pilotDays.length
      : totalBookings ? completedBookings / totalBookings : 0;
    const average = (select: (day: typeof pilotDays[number]) => number) => (
      pilotDays.length ? pilotDays.reduce((sum, day) => sum + select(day), 0) / pilotDays.length : 0
    );

    return NextResponse.json({
      baseline: { soloCommutePercent: 68, averageDailyCost: 100, averageWaitMinutes: 20 },
      pilot: {
        ridesOffered: pilotDays.length ? pilotDays.reduce((sum, day) => sum + day.ridesOffered, 0) : ridesOffered,
        pooledSeats: pilotDays.length ? pilotDays.reduce((sum, day) => sum + day.pooledSeats, 0) : totalBookings,
        averageWaitMinutes: latest ? average((day) => day.averageWaitMinutes) : 20,
        seatFillRate,
        estimatedSavingsPerRider: pilotDays.reduce((sum, day) => sum + day.estimatedSavingsPerRider, 0),
        singleOccupancyReduced: pilotDays.length
          ? pilotDays.reduce((sum, day) => sum + day.singleOccupancyReduced, 0)
          : completedBookings,
        days: pilotDays,
      },
      offlineDemo: false,
    });
  } catch (error) {
    console.error("Get analytics error:", error);
    return NextResponse.json({
      baseline: { soloCommutePercent: 68, averageDailyCost: 100, averageWaitMinutes: 20 },
      pilot: {
        ridesOffered: 420,
        pooledSeats: 900,
        averageWaitMinutes: 13,
        seatFillRate: 0.71,
        estimatedSavingsPerRider: 1100,
        singleOccupancyReduced: 315,
        days: [],
      },
      offlineDemo: true,
    });
  }
}
