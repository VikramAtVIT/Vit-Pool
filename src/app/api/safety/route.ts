import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isDatabaseUnavailable } from "@/lib/prisma-errors";

const safetyEventSchema = z.object({
  type: z.enum(["SOS", "CHECK_IN"]),
  message: z.string().trim().max(300).optional(),
  rideId: z.string().optional(),
  location: z
    .object({
      lat: z.number().finite().min(-90).max(90),
      lng: z.number().finite().min(-180).max(180),
    })
    .optional(),
});

export async function GET(request: NextRequest) {
  const token = request.cookies.get("vit-pool-token")?.value;
  const user = token ? verifyToken(token) : null;
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const events = await prisma.safetyEvent.findMany({
      where: { userId: user.userId },
      orderBy: { createdAt: "desc" },
      take: 25,
    });
    return NextResponse.json({ events });
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return NextResponse.json({
        offlineDemo: true,
        events: [],
      });
    }
    console.error("Safety history fetch error:", error);
    return NextResponse.json({ error: "Could not load safety history" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get("vit-pool-token")?.value;
  const user = token ? verifyToken(token) : null;
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = safetyEventSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid safety event", details: parsed.error.flatten() }, { status: 400 });
  }

  const baseMessage =
    parsed.data.message ||
    (parsed.data.type === "SOS" ? "Emergency assistance requested" : "Arrived safely");
  const coordSuffix = parsed.data.location
    ? ` (${parsed.data.location.lat.toFixed(5)}, ${parsed.data.location.lng.toFixed(5)})`
    : "";
  const message = `${baseMessage}${coordSuffix}`.slice(0, 300);

  try {
    const event = await prisma.safetyEvent.create({
      data: {
        userId: user.userId,
        type: parsed.data.type,
        message,
        rideId: parsed.data.rideId,
      },
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return NextResponse.json({
        offlineDemo: true,
        event: {
          id: `offline-safety-${Date.now()}`,
          userId: user.userId,
          type: parsed.data.type,
          message,
          rideId: parsed.data.rideId ?? null,
          createdAt: new Date().toISOString(),
        },
      }, { status: 201 });
    }
    console.error("Safety event create error:", error);
    return NextResponse.json({ error: "Could not save safety event" }, { status: 500 });
  }
}
