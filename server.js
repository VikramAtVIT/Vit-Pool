const http = require("node:http");
const next = require("next");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");

const dev = process.argv[2] !== "start";
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = Number(process.env.PORT || 3000);
const app = next({ dev, hostname, port });
const prisma = new PrismaClient();

function getToken(cookieHeader = "") {
  const tokenCookie = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith("vit-pool-token="));
  return tokenCookie ? decodeURIComponent(tokenCookie.slice("vit-pool-token=".length)) : null;
}

app.prepare().then(() => {
  const jwtSecret = process.env.JWT_SECRET || (dev ? "vit-pool-local-development-secret" : null);
  if (!jwtSecret) throw new Error("JWT_SECRET must be configured in production");
  const server = http.createServer((request, response) => app.getRequestHandler()(request, response));
  const io = new Server(server, {
    cors: { origin: process.env.NEXT_PUBLIC_APP_URL || `http://localhost:${port}`, credentials: true },
  });

  io.use((socket, nextSocket) => {
    const token = getToken(socket.handshake.headers.cookie);
    if (!token) return nextSocket(new Error("Authentication required"));
    try {
      socket.data.user = jwt.verify(token, jwtSecret);
      return nextSocket();
    } catch {
      return nextSocket(new Error("Invalid session"));
    }
  });

  io.on("connection", (socket) => {
    socket.data.rides = new Map();

    socket.on("ride:join", async ({ rideId }, acknowledge = () => {}) => {
      try {
        if (typeof rideId !== "string" || rideId.length > 100) return acknowledge({ error: "Invalid ride" });
        const ride = await prisma.ride.findFirst({
          where: {
            id: rideId,
            OR: [
              { driverId: socket.data.user.userId },
              { bookings: { some: { riderId: socket.data.user.userId, status: { in: ["PENDING", "ACCEPTED"] } } } },
            ],
          },
          select: { id: true, driverId: true, status: true },
        });
        if (!ride) return acknowledge({ error: "You are not a member of this ride" });

        const room = `ride:${ride.id}`;
        socket.join(room);
        socket.data.rides.set(ride.id, { driver: ride.driverId === socket.data.user.userId, status: ride.status });
        const messages = await prisma.message.findMany({
          where: { rideId: ride.id },
          orderBy: { createdAt: "asc" },
          take: 50,
          include: { sender: { select: { id: true, name: true } } },
        });
        return acknowledge({ rideId: ride.id, status: ride.status, messages });
      } catch (error) {
        console.error("Ride join error:", error);
        return acknowledge({ error: "Could not join this ride" });
      }
    });

    socket.on("ride:message", async ({ rideId, content }, acknowledge = () => {}) => {
      try {
        const membership = socket.data.rides.get(rideId);
        const message = typeof content === "string" ? content.trim() : "";
        if (!membership || message.length === 0 || message.length > 500) return acknowledge({ error: "Message must be 1–500 characters" });
        const saved = await prisma.message.create({
          data: { rideId, senderId: socket.data.user.userId, content: message },
          include: { sender: { select: { id: true, name: true } } },
        });
        io.to(`ride:${rideId}`).emit("ride:message", saved);
        return acknowledge({ ok: true });
      } catch (error) {
        console.error("Ride message error:", error);
        return acknowledge({ error: "Could not send message" });
      }
    });

    socket.on("ride:start", async ({ rideId }, acknowledge = () => {}) => {
      try {
        const membership = socket.data.rides.get(rideId);
        if (!membership?.driver) return acknowledge({ error: "Only the driver can start this ride" });
        const updated = await prisma.ride.updateMany({
          where: { id: rideId, driverId: socket.data.user.userId, status: "OPEN" },
          data: { status: "ACTIVE" },
        });
        if (!updated.count) return acknowledge({ error: "This ride cannot be started" });
        membership.status = "ACTIVE";
        io.to(`ride:${rideId}`).emit("ride:status", { rideId, status: "ACTIVE" });
        return acknowledge({ ok: true });
      } catch (error) {
        console.error("Ride start error:", error);
        return acknowledge({ error: "Could not start this ride" });
      }
    });

    socket.on("ride:location", ({ rideId, lat, lng }, acknowledge = () => {}) => {
      const membership = socket.data.rides.get(rideId);
      if (!membership?.driver) return acknowledge({ error: "Only the driver can share location" });
      if (membership.status !== "ACTIVE") return acknowledge({ error: "Start the ride before sharing location" });
      if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
        return acknowledge({ error: "Invalid location" });
      }
      io.to(`ride:${rideId}`).emit("ride:location", { rideId, lat, lng, updatedAt: new Date().toISOString() });
      return acknowledge({ ok: true });
    });
  });

  server.listen(port, hostname, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
  });
}).catch((error) => {
  console.error("Failed to start VIT-Pool:", error);
  process.exitCode = 1;
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}
