import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("vit-pool-token")?.value;
  const user = token ? verifyToken(token) : null;
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rides = await prisma.ride.findMany({
      where: { driverId: user.userId },
      include: { vehicle: true, bookings: { select: { status: true } } },
      orderBy: { departureTime: "desc" },
    });

    return NextResponse.json({ rides });
  } catch (error) {
    console.error("Get mine rides error:", error);
    if (user.userId === "demo-user-rahul") {
      const now = Date.now();
      return NextResponse.json({
        offlineDemo: true,
        rides: [{
          id: "demo-offer-kothrud",
          pickupLocality: "Kothrud",
          departureTime: new Date(now + 100 * 60 * 1000).toISOString(),
          status: "OPEN",
          availableSeats: 2,
          totalSeats: 4,
          gateSlot: "Gate 2 · 8:50 AM",
          vehicle: { type: "CAR", make: "Maruti", model: "Swift", color: "Silver" },
        }],
      });
    }
    return NextResponse.json({ rides: [] });
  }
}
