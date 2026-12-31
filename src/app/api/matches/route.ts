import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PUNE_LOCALITIES } from "@/lib/constants";

const VIT_COORDINATES = { lat: 18.4635, lng: 73.8606 };

function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const radians = (value: number) => value * Math.PI / 180;
  const latitudeDelta = radians(b.lat - a.lat);
  const longitudeDelta = radians(b.lng - a.lng);
  const haversine = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function timeDifferenceMinutes(a: string, b: string) {
  const minutes = (value: string) => {
    const [hours, mins] = value.split(":").map(Number);
    return hours * 60 + mins;
  };
  return Math.abs(minutes(a) - minutes(b));
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const locality = searchParams.get("locality")?.trim();
  const departureTime = searchParams.get("departureTime") ?? "08:15";
  const femaleOnly = searchParams.get("femaleOnly") === "true";

  if (departureTime && !/^\d{2}:\d{2}$/.test(departureTime)) {
    return NextResponse.json({ error: "departureTime must use HH:MM format" }, { status: 400 });
  }

  let rides;
  let offlineDemo = false;
  try {
    rides = await prisma.ride.findMany({
      where: {
        status: "OPEN",
        availableSeats: { gt: 0 },
        departureTime: { gt: new Date() },
        ...(femaleOnly ? { femaleOnly: true } : {}),
      },
      include: {
        driver: { select: { id: true, name: true, gender: true, greenPoints: true } },
        vehicle: true,
        bookings: { where: { status: { in: ["PENDING", "ACCEPTED"] } } },
      },
      orderBy: { departureTime: "asc" },
    });
  } catch (error) {
    console.error("Get matches error:", error);
    offlineDemo = true;
    const now = Date.now();
    rides = [
      {
        id: "demo-kothrud",
        pickupLocality: "Kothrud",
        pickupLat: 18.5074,
        pickupLng: 73.8077,
        departureTime: new Date(now + 90 * 60 * 1000),
        availableSeats: 2,
        distanceKm: 7.2,
        femaleOnly: false,
        gateSlot: "Gate 1 · 8:45 AM",
        driver: { id: "demo-aarav", name: "Aarav Kulkarni", gender: "MALE", greenPoints: 240 },
        vehicle: { type: "CAR", make: "Honda", model: "City", color: "Silver" },
      },
      {
        id: "demo-baner",
        pickupLocality: "Baner",
        pickupLat: 18.56,
        pickupLng: 73.7904,
        departureTime: new Date(now + 105 * 60 * 1000),
        availableSeats: 3,
        distanceKm: 13.2,
        femaleOnly: true,
        gateSlot: "Gate 2 · 9:10 AM",
        driver: { id: "demo-ananya", name: "Ananya Deshmukh", gender: "FEMALE", greenPoints: 310 },
        vehicle: { type: "CAR", make: "Maruti", model: "Baleno", color: "Blue" },
      },
    ].filter((ride) => !femaleOnly || ride.femaleOnly);
  }

  const origin = PUNE_LOCALITIES.find((item) => item.name.toLowerCase() === locality?.toLowerCase());
  const scored = rides.map((ride) => {
    const rideOrigin = PUNE_LOCALITIES.find((item) => item.name.toLowerCase() === ride.pickupLocality.toLowerCase());
    const originDistance = origin && rideOrigin
      ? distanceKm(origin, rideOrigin)
      : locality && ride.pickupLocality.toLowerCase() !== locality.toLowerCase() ? 8 : 0;
    const arrivalDistance = distanceKm(
      { lat: ride.pickupLat, lng: ride.pickupLng },
      VIT_COORDINATES,
    );
    const timeDelta = timeDifferenceMinutes(departureTime, ride.departureTime.toTimeString().slice(0, 5));
    const score = Math.max(50, Math.round(100 - Math.min(originDistance * 2, 25) - Math.min(timeDelta * 0.6, 30) - Math.min(arrivalDistance * 0.15, 8)));
    return { ...ride, matchScore: score, matchDistanceKm: Math.round(originDistance * 10) / 10, timeDifferenceMinutes: timeDelta };
  }).sort((a, b) => b.matchScore - a.matchScore);

  return NextResponse.json({ matches: scored, offlineDemo });
}
