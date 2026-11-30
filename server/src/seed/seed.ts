import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('⚡ Starting Voltix database seeding...');

  // Clean existing data
  await prisma.activityLog.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.systemSettings.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.review.deleteMany();
  await prisma.chargingSession.deleteMany();
  await prisma.connector.deleteMany();
  await prisma.station.deleteMany();
  await prisma.user.deleteMany();

  const hashedPassword = await bcrypt.hash('password123', 10);

  // 1. Seed Users
  console.log('👤 Creating users & roles...');
  const superAdmin = await prisma.user.create({
    data: {
      name: 'Dr. Tariq Al-Mansoor',
      email: 'superadmin@voltix.io',
      password: hashedPassword,
      role: 'SUPER_ADMIN',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    },
  });

  const adminRiyadh = await prisma.user.create({
    data: {
      name: 'Khalid Al-Ghamdi',
      email: 'admin.riyadh@voltix.io',
      password: hashedPassword,
      role: 'ADMIN',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    },
  });

  const adminDubai = await prisma.user.create({
    data: {
      name: 'Mariam Al-Hashemi',
      email: 'admin.dubai@voltix.io',
      password: hashedPassword,
      role: 'ADMIN',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
    },
  });

  const carOwnerFahad = await prisma.user.create({
    data: {
      name: 'Fahad Al-Otaibi',
      email: 'fahad@tesla.io',
      password: hashedPassword,
      role: 'USER',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
      carModel: 'Tesla Model 3 Long Range',
      carBatteryKwh: 75.0,
      carRangeKm: 495,
      carConnector: 'CCS2',
    },
  });

  const carOwnerSarah = await prisma.user.create({
    data: {
      name: 'Sarah Jenkins',
      email: 'sarah@porsche.io',
      password: hashedPassword,
      role: 'USER',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80',
      carModel: 'Hyundai Ioniq 5 AWD',
      carBatteryKwh: 77.4,
      carRangeKm: 450,
      carConnector: 'CCS2',
    },
  });

  // 2. Seed Charging Stations
  console.log('⚡ Creating premium charging stations...');

  const stationKAFD = await prisma.station.create({
    data: {
      name: 'Voltix HyperHub — KAFD Business District',
      description: 'Ultra-high-speed charging terminal in the heart of King Abdullah Financial District. Features high-power liquid-cooled cables and complimentary executive lounge access.',
      address: 'King Fahd Road, KAFD Tower 4.08',
      city: 'Riyadh',
      country: 'Saudi Arabia',
      lat: 24.7648,
      lng: 46.6432,
      imageUrl: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1200&q=80',
      status: 'AVAILABLE',
      operator: 'Voltix SuperCharge Network',
      is24Hours: true,
      parkingFee: 'Free 90 mins with charging',
      amenities: 'Executive Lounge, Starbucks, High-Speed Starlink WiFi, Valet Service',
      adminId: adminRiyadh.id,
      connectors: {
        create: [
          {
            type: 'CCS2',
            powerKw: 350,
            pricePerKwh: 0.32,
            totalCount: 8,
            availableCount: 6,
            status: 'AVAILABLE',
          },
          {
            type: 'TYPE_2',
            powerKw: 22,
            pricePerKwh: 0.18,
            totalCount: 4,
            availableCount: 3,
            status: 'AVAILABLE',
          },
        ],
      },
    },
  });

  const stationKingdom = await prisma.station.create({
    data: {
      name: 'Kingdom Centre Ultra Supercharger',
      description: 'Covered underground premium EV hub with direct elevator access to the Sky Bridge and luxury shopping galleries.',
      address: 'Al Olaya Street, Kingdom Tower B2',
      city: 'Riyadh',
      country: 'Saudi Arabia',
      lat: 24.7115,
      lng: 46.6744,
      imageUrl: 'https://images.unsplash.com/photo-1558441719-7569106093d6?auto=format&fit=crop&w=1200&q=80',
      status: 'AVAILABLE',
      operator: 'Tesla & Voltix Dual Station',
      is24Hours: true,
      parkingFee: 'Free validated parking',
      amenities: 'Shopping Mall, Fine Dining, Cinema, Restrooms, 24/7 Security',
      adminId: adminRiyadh.id,
      connectors: {
        create: [
          {
            type: 'TESLA_SUPERCHARGER',
            powerKw: 250,
            pricePerKwh: 0.30,
            totalCount: 8,
            availableCount: 5,
            status: 'AVAILABLE',
          },
          {
            type: 'CCS2',
            powerKw: 150,
            pricePerKwh: 0.28,
            totalCount: 4,
            availableCount: 3,
            status: 'AVAILABLE',
          },
        ],
      },
    },
  });

  const stationNakheel = await prisma.station.create({
    data: {
      name: 'Al Nakheel Mall Smart Charger',
      description: 'Convenient outdoor shade-canopied charging bays located right near Gate 1. Solar-powered canopy with integrated smart lighting.',
      address: 'Al Imam Saud Ibn Abdul Aziz Road',
      city: 'Riyadh',
      country: 'Saudi Arabia',
      lat: 24.7686,
      lng: 46.7153,
      imageUrl: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1200&q=80',
      status: 'BUSY',
      operator: 'Voltix EcoHub',
      is24Hours: true,
      parkingFee: 'Free',
      amenities: 'Mall Access, Kids Zone, Car Wash, Food Court',
      adminId: adminRiyadh.id,
      connectors: {
        create: [
          {
            type: 'CCS2',
            powerKw: 150,
            pricePerKwh: 0.26,
            totalCount: 6,
            availableCount: 1,
            status: 'BUSY',
          },
          {
            type: 'CHAdeMO',
            powerKw: 50,
            pricePerKwh: 0.22,
            totalCount: 2,
            availableCount: 1,
            status: 'AVAILABLE',
          },
        ],
      },
    },
  });

  const stationJeddahCorniche = await prisma.station.create({
    data: {
      name: 'Red Sea HyperCharge — Jeddah Waterfront',
      description: 'Panoramic coastal fast charging station along the Jeddah Corniche. Watch the sunset over the Red Sea while charging at 350kW.',
      address: 'Corniche Commercial Promenade, Al Shate’e',
      city: 'Jeddah',
      country: 'Saudi Arabia',
      lat: 21.6169,
      lng: 39.1084,
      imageUrl: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1200&q=80',
      status: 'AVAILABLE',
      operator: 'Voltix Coastal Fastway',
      is24Hours: true,
      parkingFee: 'Free for EV drivers',
      amenities: 'Sea View Cafe, Promenade Walkway, Restrooms, Prayer Room',
      adminId: adminRiyadh.id,
      connectors: {
        create: [
          {
            type: 'CCS2',
            powerKw: 350,
            pricePerKwh: 0.34,
            totalCount: 6,
            availableCount: 5,
            status: 'AVAILABLE',
          },
          {
            type: 'TYPE_2',
            powerKw: 22,
            pricePerKwh: 0.18,
            totalCount: 4,
            availableCount: 4,
            status: 'AVAILABLE',
          },
        ],
      },
    },
  });

  const stationDowntownDubai = await prisma.station.create({
    data: {
      name: 'Voltix Megawatt Hub — Downtown Dubai',
      description: 'Flagship luxury charging facility situated moments from Burj Khalifa and Dubai Mall. Premium lounge with baristas and work pods.',
      address: 'Sheikh Mohammed bin Rashid Blvd, Downtown',
      city: 'Dubai',
      country: 'United Arab Emirates',
      lat: 25.1972,
      lng: 55.2744,
      imageUrl: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80',
      status: 'AVAILABLE',
      operator: 'Voltix UAE Fleet',
      is24Hours: true,
      parkingFee: 'Complimentary 2 hours',
      amenities: 'VIP Work Pods, Artisan Coffee, Restrooms, Valet Service',
      adminId: adminDubai.id,
      connectors: {
        create: [
          {
            type: 'CCS2',
            powerKw: 350,
            pricePerKwh: 0.35,
            totalCount: 8,
            availableCount: 7,
            status: 'AVAILABLE',
          },
          {
            type: 'TESLA_SUPERCHARGER',
            powerKw: 250,
            pricePerKwh: 0.32,
            totalCount: 6,
            availableCount: 4,
            status: 'AVAILABLE',
          },
        ],
      },
    },
  });

  const stationHighwayQassim = await prisma.station.create({
    data: {
      name: 'Highway Express Corridor — Al Majma’ah Rest Station',
      description: 'Crucial highway fast charging link along Route 65 connecting Riyadh to Qassim and the North. Ultra-fast turnaround.',
      address: 'Highway 65 Service Center, Km 180',
      city: 'Al Majma’ah',
      country: 'Saudi Arabia',
      lat: 25.9042,
      lng: 45.3421,
      imageUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
      status: 'AVAILABLE',
      operator: 'Voltix Intercity Corridor',
      is24Hours: true,
      parkingFee: 'Free',
      amenities: 'SASCO Palm Cafe, Convenience Store, Prayer Room, 24/7 Restrooms',
      adminId: adminRiyadh.id,
      connectors: {
        create: [
          {
            type: 'CCS2',
            powerKw: 200,
            pricePerKwh: 0.30,
            totalCount: 4,
            availableCount: 3,
            status: 'AVAILABLE',
          },
        ],
      },
    },
  });

  // 3. Seed Reviews
  console.log('⭐ Adding reviews...');
  await prisma.review.create({
    data: {
      userId: carOwnerFahad.id,
      stationId: stationKAFD.id,
      rating: 5,
      comment: 'Blazing fast 350kW charger! Took my Model 3 from 15% to 80% in just 18 minutes while I grabbed an espresso in the lounge. Pristine clean facility.',
      reply: 'Thank you Fahad! Delighted to keep your journeys electric and seamless.',
    },
  });

  await prisma.review.create({
    data: {
      userId: carOwnerSarah.id,
      stationId: stationKAFD.id,
      rating: 5,
      comment: 'The 800V architecture on my Ioniq 5 pulled maximum 240kW here without any throttling. One of the best charging hubs in the Kingdom!',
    },
  });

  await prisma.review.create({
    data: {
      userId: carOwnerFahad.id,
      stationId: stationKingdom.id,
      rating: 4,
      comment: 'Very convenient location right under Kingdom Centre. Cables were in good condition. A little tight getting through the basement ramp at peak hours, but chargers work flawlessly.',
    },
  });

  // 4. Seed Favorites
  console.log('❤️ Adding user favorites...');
  await prisma.favorite.create({
    data: {
      userId: carOwnerFahad.id,
      stationId: stationKAFD.id,
    },
  });
  await prisma.favorite.create({
    data: {
      userId: carOwnerFahad.id,
      stationId: stationKingdom.id,
    },
  });

  // 5. Seed Charging Sessions (Historical & Active)
  console.log('⚡ Adding charging sessions & eco metrics...');
  const kafdCcsConnector = await prisma.connector.findFirst({
    where: { stationId: stationKAFD.id, type: 'CCS2' },
  });

  if (kafdCcsConnector) {
    // Completed session 1
    await prisma.chargingSession.create({
      data: {
        userId: carOwnerFahad.id,
        stationId: stationKAFD.id,
        connectorId: kafdCcsConnector.id,
        startTime: new Date(Date.now() - 3600000 * 48), // 2 days ago
        endTime: new Date(Date.now() - 3600000 * 47),
        status: 'COMPLETED',
        startSoc: 18,
        currentSoc: 82,
        targetSoc: 80,
        kwhDelivered: 48.6,
        cost: 15.55,
        co2SavedKg: 21.8,
        chargingPowerKw: 175.0,
      },
    });

    // Completed session 2
    await prisma.chargingSession.create({
      data: {
        userId: carOwnerSarah.id,
        stationId: stationKAFD.id,
        connectorId: kafdCcsConnector.id,
        startTime: new Date(Date.now() - 3600000 * 24),
        endTime: new Date(Date.now() - 3600000 * 23.5),
        status: 'COMPLETED',
        startSoc: 12,
        currentSoc: 85,
        targetSoc: 80,
        kwhDelivered: 56.4,
        cost: 18.05,
        co2SavedKg: 25.4,
        chargingPowerKw: 220.0,
      },
    });

    // Active session for carOwnerFahad!
    await prisma.chargingSession.create({
      data: {
        userId: carOwnerFahad.id,
        stationId: stationKAFD.id,
        connectorId: kafdCcsConnector.id,
        startTime: new Date(Date.now() - 1000 * 60 * 14), // started 14 mins ago
        status: 'CHARGING',
        startSoc: 24,
        currentSoc: 68,
        targetSoc: 85,
        kwhDelivered: 33.2,
        cost: 10.62,
        co2SavedKg: 14.9,
        chargingPowerKw: 145.0,
      },
    });
  }

  // 6. Seed Driver Vehicles (S1-05)
  console.log('🚗 Seeding driver vehicles...');
  await prisma.vehicle.createMany({
    data: [
      {
        userId: carOwnerFahad.id,
        make: 'Tesla',
        model: 'Model 3 Long Range',
        year: 2025,
        licensePlate: 'KSA 4421',
        batteryKwh: 75.0,
        rangeKm: 495,
        connectorType: 'CCS2',
        isPrimary: true,
      },
      {
        userId: carOwnerFahad.id,
        make: 'Lucid',
        model: 'Air Touring',
        year: 2026,
        licensePlate: 'RUH 8810',
        batteryKwh: 92.0,
        rangeKm: 650,
        connectorType: 'CCS2',
        isPrimary: false,
      },
      {
        userId: carOwnerSarah.id,
        make: 'Hyundai',
        model: 'Ioniq 5 AWD',
        year: 2025,
        licensePlate: 'JED 3190',
        batteryKwh: 77.4,
        rangeKm: 450,
        connectorType: 'CCS2',
        isPrimary: true,
      },
    ],
  });

  // 7. Seed Default System Settings & Initial Audit Trail (S3-02)
  console.log('⚙️ Seeding system settings & activity logs...');
  await prisma.systemSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      platformName: 'Voltix EV Network',
      allowPublicRegistration: true,
      defaultPricePerKwh: 0.28,
      maxFailedLoginAttempts: 5,
      lockoutDurationMins: 15,
      sessionTimeoutMins: 120,
    },
  });

  await prisma.activityLog.createMany({
    data: [
      {
        actorId: superAdmin.id,
        actorEmail: superAdmin.email,
        actorRole: superAdmin.role,
        action: 'SYSTEM_INITIALIZED',
        entityType: 'SYSTEM',
        entityId: 'default',
        details: 'Initialized Voltix EV Network platform and default security policies',
      },
      {
        actorId: adminRiyadh.id,
        actorEmail: adminRiyadh.email,
        actorRole: adminRiyadh.role,
        action: 'STATION_CREATED',
        entityType: 'STATION',
        entityId: stationKAFD.id,
        details: `Provisioned flagship station "${stationKAFD.name}" (Riyadh)`,
      },
    ],
  });

  console.log('✅ Voltix database seed completed successfully!');
  console.log('Credentials:');
  console.log('  👑 Super Admin: superadmin@voltix.io / password123');
  console.log('  🛠️ Admin:       admin.riyadh@voltix.io / password123');
  console.log('  🚗 Car Owner:   fahad@tesla.io / password123');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
