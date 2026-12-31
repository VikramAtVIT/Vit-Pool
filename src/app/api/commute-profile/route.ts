import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const profileSchema = z.object({
  locality: z.string().trim().min(2).max(80),
  departureTime: z.string().regex(/^\d{2}:\d{2}$/),
  returnTime: z.string().regex(/^\d{2}:\d{2}$/),
  daysOfWeek: z.array(z.enum(["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"])).min(1),
  waitingPoint: z.string().trim().max(120).optional().default(""),
  dailyCost: z.number().finite().min(0).max(10000),
});

function getUserId(request: NextRequest) {
  const token = request.cookies.get("vit-pool-token")?.value;
  return token ? verifyToken(token)?.userId : undefined;
}

export async function GET(request: NextRequest) {
  const userId = getUserId(request);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const route = await prisma.route.findUnique({ where: { userId } });
    return NextResponse.json({ route });
  } catch (error) {
    console.error("Get commute profile error:", error);
    return NextResponse.json({
      offlineDemo: true,
      route: {
        originLocality: "Kothrud",
        departureTime: "08:15",
        returnTime: "17:30",
        waitingPoint: "Kothrud bus stop",
        dailyCost: 100,
        daysOfWeek: ["MON", "TUE", "WED", "THU", "FRI"],
      },
    });
  }
}

export async function POST(request: NextRequest) {
  const userId = getUserId(request);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = profileSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid commute profile", details: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  try {
    const route = await prisma.route.upsert({
      where: { userId },
      create: {
        userId,
        originLocality: data.locality,
        departureTime: data.departureTime,
        returnTime: data.returnTime,
        daysOfWeek: data.daysOfWeek,
        dailyCost: data.dailyCost,
        waitingPoint: data.waitingPoint || null,
      },
      update: {
        originLocality: data.locality,
        departureTime: data.departureTime,
        returnTime: data.returnTime,
        daysOfWeek: data.daysOfWeek,
        dailyCost: data.dailyCost,
        waitingPoint: data.waitingPoint || null,
      },
    });

    return NextResponse.json({ route });
  } catch (error) {
    console.error("Save commute profile error:", error);
    return NextResponse.json({
      offlineDemo: true,
      route: {
        userId,
        originLocality: data.locality,
        departureTime: data.departureTime,
        returnTime: data.returnTime,
        waitingPoint: data.waitingPoint || null,
        dailyCost: data.dailyCost,
        daysOfWeek: data.daysOfWeek,
      },
    });
  }
}
