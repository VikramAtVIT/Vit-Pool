import { PrismaClient, Role, Gender, VehicleType, RideStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const LOCALITIES = [
  { name: 'Kothrud',        lat: 18.5074, lng: 73.8077, distKm: 7.2  },
  { name: 'Hinjewadi',      lat: 18.5912, lng: 73.7390, distKm: 18.5 },
  { name: 'Wakad',          lat: 18.5985, lng: 73.7612, distKm: 16.8 },
  { name: 'Baner',          lat: 18.5600, lng: 73.7904, distKm: 13.2 },
  { name: 'Hadapsar',       lat: 18.5089, lng: 73.9259, distKm: 10.5 },
  { name: 'Sinhagad Road',  lat: 18.4700, lng: 73.8260, distKm: 4.8  },
  { name: 'Khed Shivapur',  lat: 18.3540, lng: 73.8070, distKm: 12.0 },
  { name: 'Warje',          lat: 18.4847, lng: 73.8120, distKm: 5.5  },
  { name: 'Karve Nagar',    lat: 18.4927, lng: 73.8302, distKm: 3.8  },
  { name: 'Aundh',         lat: 18.5589, lng: 73.8083, distKm: 11.0 },
  { name: 'Viman Nagar',   lat: 18.5679, lng: 73.9143, distKm: 14.0 },
  { name: 'Katraj',        lat: 18.4530, lng: 73.8630, distKm: 2.5  },
];

async function main() {
  console.log('🌱 Seeding VIT-Pool database...\n');

  // Create users
  const hashedPw = await bcrypt.hash('password123', 10);

  const users = await Promise.all([
    prisma.user.upsert({
      where: { email: 'rahul.sharma@vit.edu' },
      update: {},
      create: {
        email: 'rahul.sharma@vit.edu',
        name: 'Rahul Sharma',
        password: hashedPw,
        role: Role.BOTH,
        gender: Gender.MALE,
        phone: '9876543210',
        greenPoints: 240,
        co2Saved: 50.4,
      },
    }),
    prisma.user.upsert({
      where: { email: 'priya.mehta@vit.edu' },
      update: {},
      create: {
        email: 'priya.mehta@vit.edu',
        name: 'Priya Mehta',
        password: hashedPw,
        role: Role.RIDER,
        gender: Gender.FEMALE,
        phone: '9876543211',
        greenPoints: 120,
        co2Saved: 25.2,
      },
    }),
    prisma.user.upsert({
      where: { email: 'anjali.kumar@vit.edu' },
      update: {},
      create: {
        email: 'anjali.kumar@vit.edu',
        name: 'Anjali Kumar',
        password: hashedPw,
        role: Role.BOTH,
        gender: Gender.FEMALE,
        phone: '9876543212',
        greenPoints: 380,
        co2Saved: 79.8,
      },
    }),
    prisma.user.upsert({
      where: { email: 'staff.patil@vit.edu' },
      update: {},
      create: {
        email: 'staff.patil@vit.edu',
        name: 'Prof. Suresh Patil',
        password: hashedPw,
        role: Role.DRIVER,
        gender: Gender.MALE,
        phone: '9876543213',
        greenPoints: 560,
        co2Saved: 117.6,
      },
    }),
    prisma.user.upsert({
      where: { email: 'sneha.joshi@vit.edu' },
      update: {},
      create: {
        email: 'sneha.joshi@vit.edu',
        name: 'Sneha Joshi',
        password: hashedPw,
        role: Role.BOTH,
        gender: Gender.FEMALE,
        phone: '9876543214',
        greenPoints: 310,
        co2Saved: 65.1,
      },
    }),
    prisma.user.upsert({
      where: { email: 'arjun.desai@vit.edu' },
      update: {},
      create: {
        email: 'arjun.desai@vit.edu',
        name: 'Arjun Desai',
        password: hashedPw,
        role: Role.BOTH,
        gender: Gender.MALE,
        phone: '9876543215',
        greenPoints: 180,
        co2Saved: 37.8,
      },
    }),
  ]);

  console.log(`✅ Created ${users.length} users`);

  // Create vehicles
  const vehicles = await Promise.all([
    prisma.vehicle.upsert({
      where: { plateNumber: 'MH12-AB-1234' },
      update: {},
      create: {
        userId: users[0].id,
        type: VehicleType.CAR,
        make: 'Honda',
        model: 'City',
        color: 'Silver',
        plateNumber: 'MH12-AB-1234',
        totalSeats: 4,
      },
    }),
    prisma.vehicle.upsert({
      where: { plateNumber: 'MH12-CD-5678' },
      update: {},
      create: {
        userId: users[2].id,
        type: VehicleType.CAR,
        make: 'Maruti',
        model: 'Swift',
        color: 'White',
        plateNumber: 'MH12-CD-5678',
        totalSeats: 4,
      },
    }),
    prisma.vehicle.upsert({
      where: { plateNumber: 'MH12-EF-9012' },
      update: {},
      create: {
        userId: users[3].id,
        type: VehicleType.CAR,
        make: 'Toyota',
        model: 'Innova',
        color: 'Grey',
        plateNumber: 'MH12-EF-9012',
        totalSeats: 6,
      },
    }),
    prisma.vehicle.upsert({
      where: { plateNumber: 'MH12-GH-3456' },
      update: {},
      create: {
        userId: users[4].id,
        type: VehicleType.BIKE,
        make: 'Honda',
        model: 'Activa',
        color: 'Blue',
        plateNumber: 'MH12-GH-3456',
        totalSeats: 1,
      },
    }),
    prisma.vehicle.upsert({
      where: { plateNumber: 'MH12-IJ-7890' },
      update: {},
      create: {
        userId: users[5].id,
        type: VehicleType.CAR,
        make: 'Hyundai',
        model: 'i20',
        color: 'Red',
        plateNumber: 'MH12-IJ-7890',
        totalSeats: 4,
      },
    }),
  ]);

  console.log(`✅ Created ${vehicles.length} vehicles`);

  // Tomorrow's date for rides
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const makeTime = (hour: number, min: number) => {
    const d = new Date(tomorrow);
    d.setHours(hour, min, 0, 0);
    return d;
  };

  // Create rides
  const rideData = [
    { loc: LOCALITIES[0], driver: users[0], vehicle: vehicles[0], time: makeTime(8, 0),  seats: 3, femaleOnly: false, fuel: 0 },
    { loc: LOCALITIES[1], driver: users[3], vehicle: vehicles[2], time: makeTime(8, 30), seats: 5, femaleOnly: false, fuel: 0 },
    { loc: LOCALITIES[2], driver: users[5], vehicle: vehicles[4], time: makeTime(7, 45), seats: 3, femaleOnly: false, fuel: 0 },
    { loc: LOCALITIES[3], driver: users[2], vehicle: vehicles[1], time: makeTime(9, 0),  seats: 3, femaleOnly: true,  fuel: 0 },
    { loc: LOCALITIES[4], driver: users[0], vehicle: vehicles[0], time: makeTime(8, 15), seats: 2, femaleOnly: false, fuel: 0 },
    { loc: LOCALITIES[5], driver: users[4], vehicle: vehicles[3], time: makeTime(8, 45), seats: 1, femaleOnly: true,  fuel: 0 },
    { loc: LOCALITIES[6], driver: users[3], vehicle: vehicles[2], time: makeTime(7, 30), seats: 4, femaleOnly: false, fuel: 0 },
    { loc: LOCALITIES[7], driver: users[2], vehicle: vehicles[1], time: makeTime(9, 15), seats: 2, femaleOnly: true,  fuel: 0 },
  ];

  const rides = [];
  for (let index = 0; index < rideData.length; index++) {
    const r = rideData[index];
    const data = {
        driverId: r.driver.id,
        vehicleId: r.vehicle.id,
        pickupLocality: r.loc.name,
        pickupLat: r.loc.lat,
        pickupLng: r.loc.lng,
        pickupAddress: `${r.loc.name}, Pune`,
        departureTime: r.time,
        availableSeats: r.seats,
        totalSeats: r.seats,
        fuelContribution: r.fuel,
        femaleOnly: r.femaleOnly,
        distanceKm: r.loc.distKm,
        status: RideStatus.OPEN,
        seedKey: `demo-ride-${index + 1}`,
      };
    const ride = await prisma.ride.upsert({
      where: { seedKey: data.seedKey },
      create: data,
      update: data,
    });
    rides.push(ride);
  }

  console.log(`✅ Created ${rides.length} rides`);

  await prisma.route.upsert({
    where: { userId: users[1].id },
    create: {
      userId: users[1].id,
      originLocality: 'Kothrud',
      originLat: LOCALITIES[0].lat,
      originLng: LOCALITIES[0].lng,
      departureTime: '08:15',
      returnTime: '17:30',
      daysOfWeek: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
      dailyCost: 100,
      averageWait: 20,
      waitingPoint: 'Kothrud bus stop',
    },
    update: {},
  });

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let day = 0; day < 30; day += 1) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - day);
    await prisma.pilotMetric.upsert({
      where: { date },
      create: {
        date,
        ridesOffered: 12 + (day % 5),
        pooledSeats: 27 + (day % 7),
        averageWaitMinutes: Math.max(11, 16 - (day % 6)),
        seatFillRate: 0.68 + (day % 4) * 0.03,
        estimatedSavingsPerRider: 20 + (day % 8) * 5,
        singleOccupancyReduced: 8 + (day % 6),
      },
      update: {},
    });
  }

  // Add a sample booking
  await prisma.booking.upsert({
    where: { riderId_rideId: { riderId: users[1].id, rideId: rides[0].id } },
    create: {
      riderId: users[1].id,
      rideId: rides[0].id,
      status: 'PENDING',
      seatsBooked: 1,
    },
    update: {},
  });

  console.log('✅ Created sample booking');
  console.log('\n🎉 Seed complete! Demo accounts:');
  console.log('  rahul.sharma@vit.edu  — Driver/Rider (password123)');
  console.log('  priya.mehta@vit.edu   — Rider (password123)');
  console.log('  anjali.kumar@vit.edu  — Driver/Rider, Female-Only host (password123)');
  console.log('  staff.patil@vit.edu   — Driver, Staff (password123)');
  console.log('  All demo accounts use the password: password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
