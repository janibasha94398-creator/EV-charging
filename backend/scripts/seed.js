/**
 * Development Seed Script for ChargeShare
 * Creates realistic sample data for local development & academic demonstration.
 * Run with: npm run seed
 * Safe to run multiple times (idempotent upsert by email / key).
 */
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Provider = require('../models/Provider');
const ChargingPoint = require('../models/ChargingPoint');
const Booking = require('../models/Booking');
const ChargingSession = require('../models/ChargingSession');
const Review = require('../models/Review');
const Favourite = require('../models/Favourite');
const Notification = require('../models/Notification');
const Complaint = require('../models/Complaint');
const { buildSlotDate, calculateCost } = require('../services/bookingService');

const SEED_NOTICE = () => {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to run development seed script in production.');
    process.exit(1);
  }
};

const hash = (pw) => bcrypt.hash(pw, 10);

const upsertUser = async (data, passwordHash) => {
  let user = await User.findOne({ email: data.email });
  if (!user) {
    user = await User.create({ ...data, passwordHash });
  }
  return user;
};

const run = async () => {
  SEED_NOTICE();
  await connectDB();
  console.log('Seeding ChargeShare development database...');

  const adminPass = await hash(process.env.SEED_ADMIN_PASSWORD || 'Admin@12345');
  const providerPass = await hash('Provider@12345');
  const customerPass = await hash('Customer@12345');

  // 1. Admin
  const admin = await upsertUser(
    {
      name: 'ChargeShare Admin',
      email: 'admin@chargeshare.dev',
      phone: '9800000001',
      role: 'admin',
      isActive: true,
      isEmailVerified: true,
    },
    adminPass
  );

  // 2. Customers
  const customer1 = await upsertUser(
    {
      name: 'Arjun Menon',
      email: 'arjun.customer@chargeshare.dev',
      phone: '9845011223',
      role: 'customer',
      isActive: true,
      isEmailVerified: true,
      address: {
        state: 'Kerala',
        district: 'Ernakulam',
        city: 'Kochi',
        area: 'Edappally',
        pinCode: '682024',
      },
      vehicles: [
        {
          vehicleType: '4-Wheeler (Car)',
          brand: 'Tata',
          model: 'Nexon EV LR',
          registrationNumber: 'KL07CX4021',
          batteryCapacityKWh: 40.5,
          connectorType: 'Type 2 AC',
          isDefault: true,
        },
        {
          vehicleType: '2-Wheeler',
          brand: 'Ather',
          model: '450X',
          registrationNumber: 'KL07CZ8821',
          batteryCapacityKWh: 3.7,
          connectorType: '15A / IEC 60309',
          isDefault: false,
        },
      ],
    },
    customerPass
  );

  const customer2 = await upsertUser(
    {
      name: 'Priya Nair',
      email: 'priya.customer@chargeshare.dev',
      phone: '9895022334',
      role: 'customer',
      isActive: true,
      isEmailVerified: true,
      address: {
        state: 'Karnataka',
        district: 'Bengaluru Urban',
        city: 'Bengaluru',
        area: 'Indiranagar',
        pinCode: '560038',
      },
      vehicles: [
        {
          vehicleType: '4-Wheeler (Car)',
          brand: 'MG',
          model: 'ZS EV',
          registrationNumber: 'KA03MN9912',
          batteryCapacityKWh: 50.3,
          connectorType: 'CCS2',
          isDefault: true,
        },
      ],
    },
    customerPass
  );

  // 3. Providers
  const providerUsers = [
    {
      user: {
        name: 'Suresh Kumar',
        email: 'suresh.provider@chargeshare.dev',
        phone: '9447112233',
        role: 'provider',
        isActive: true,
        isEmailVerified: true,
      },
      profile: {
        businessName: 'GreenDrive Home Hub',
        description:
          'Dedicated 7.4 kW Type-2 wallbox charger installed inside a covered residential carport near Lulu Mall, Edappally. Equipped with dedicated MCB/RCCB and separate sub-meter.',
        contactNumber: '9447112233',
        publicContactAllowed: true,
        upiId: 'greendrive.kochi@okaxis',
        address: 'House No. 14, Green Park Avenue, Edappally',
        state: 'Kerala',
        district: 'Ernakulam',
        city: 'Kochi',
        area: 'Edappally',
        pinCode: '682024',
        verificationStatus: 'approved',
        verificationNotes: 'Equipment safety checklist and property proof reviewed during dev seed.',
        verifiedAt: new Date(),
        verifiedBy: admin._id,
      },
    },
    {
      user: {
        name: 'Ramesh Shenoy',
        email: 'ramesh.provider@chargeshare.dev',
        phone: '9880445566',
        role: 'provider',
        isActive: true,
        isEmailVerified: true,
      },
      profile: {
        businessName: 'VoltPoint Commercial Plaza',
        description:
          'Commercial EV charging facility with dual Type-2 AC and 22 kW fast AC chargers plus dedicated customer parking in Indiranagar.',
        contactNumber: '9880445566',
        publicContactAllowed: true,
        upiId: 'voltpoint.blr@okhdfcbank',
        address: '2nd Cross, 100 Feet Road, Indiranagar',
        state: 'Karnataka',
        district: 'Bengaluru Urban',
        city: 'Bengaluru',
        area: 'Indiranagar',
        pinCode: '560038',
        verificationStatus: 'approved',
        verificationNotes: 'Commercial electrical compliance verified.',
        verifiedAt: new Date(),
        verifiedBy: admin._id,
      },
    },
    {
      user: {
        name: 'Meera Iyer',
        email: 'meera.provider@chargeshare.dev',
        phone: '9840778899',
        role: 'provider',
        isActive: true,
        isEmailVerified: true,
      },
      profile: {
        businessName: 'EcoSpark Villa Charging',
        description:
          'Solar-assisted villa charging facility in Adyar suitable for both 4-wheelers and 2-wheelers. Protected parking with CCTV.',
        contactNumber: '9840778899',
        publicContactAllowed: true,
        upiId: 'ecospark.chn@oksbi',
        address: '28 Gandhi Nagar 3rd Main Road, Adyar',
        state: 'Tamil Nadu',
        district: 'Chennai',
        city: 'Chennai',
        area: 'Adyar',
        pinCode: '600020',
        verificationStatus: 'approved',
        verificationNotes: 'Verified residential wallbox installation.',
        verifiedAt: new Date(),
        verifiedBy: admin._id,
      },
    },
    {
      user: {
        name: 'Vikram Deshmukh',
        email: 'vikram.provider@chargeshare.dev',
        phone: '9822334455',
        role: 'provider',
        isActive: true,
        isEmailVerified: true,
      },
      profile: {
        businessName: 'Sahyadri EV Corner',
        description:
          'Newly installed office parking charging station awaiting admin verification in Hinjewadi Phase 1.',
        contactNumber: '9822334455',
        publicContactAllowed: true,
        address: 'Plot 9, Infotech Link Road, Hinjewadi',
        state: 'Maharashtra',
        district: 'Pune',
        city: 'Pune',
        area: 'Hinjewadi',
        pinCode: '411057',
        verificationStatus: 'pending',
        verificationNotes: '',
      },
    },
  ];

  const providers = [];
  for (const item of providerUsers) {
    const u = await upsertUser(item.user, providerPass);
    let p = await Provider.findOne({ userId: u._id });
    if (!p) {
      p = await Provider.create({ userId: u._id, ...item.profile });
    }
    providers.push({ user: u, provider: p });
  }

  // 4. Charging Points
  const cpDefinitions = [
    {
      providerId: providers[0].provider._id,
      facilityName: 'GreenDrive 7.4kW Carport Wallbox',
      description:
        'Safe covered carport with dedicated 7.4 kW AC Type-2 wallbox and 15A industrial EV socket for two-wheelers. Drinking water and seating available during daytime charging.',
      facilityType: 'Residential',
      address: 'House No. 14, Green Park Avenue, Near Lulu Mall, Edappally',
      state: 'Kerala',
      district: 'Ernakulam',
      city: 'Kochi',
      area: 'Edappally',
      pinCode: '682024',
      locationCoordinates: { type: 'Point', coordinates: [76.3083, 10.0261] },
      connectorTypes: ['Type 2 AC', '15A / IEC 60309'],
      supportedVehicles: ['2-Wheeler', '4-Wheeler (Car)', 'SUV'],
      powerKW: 7.4,
      pricePerKWh: 10,
      operatingHours: {
        openTime: '06:00',
        closeTime: '22:00',
        is24Hours: false,
        daysOpen: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      },
      parkingAvailable: true,
      parkingDetails: 'Covered private driveway fits 1 car + 2 two-wheelers',
      chargingPointCount: 2,
      safetyDetails: {
        equipmentType: '7.4 kW AC Smart Wallbox Charger',
        chargerBrandModel: 'Tata Power EZ Charge Home AC 7.4kW',
        hasDedicatedCircuit: true,
        hasEarthing: true,
        hasRccbOrMcb: true,
        hasWeatherProtection: true,
        hasPropertyPermission: true,
        safetyNotes: 'Type-B RCCB protection, proper copper earthing pit, IP54 enclosure.',
      },
      availabilityStatus: 'available',
      verificationStatus: 'verified',
      isActive: true,
    },
    {
      providerId: providers[0].provider._id,
      facilityName: 'GreenDrive Kakkanad Smart Annex',
      description:
        'Convenient workplace-adjacent EV charger close to Infopark expressway. Ideal for IT commuters.',
      facilityType: 'Office',
      address: 'Building 4, Seaport-Airport Road, Kakkanad',
      state: 'Kerala',
      district: 'Ernakulam',
      city: 'Kochi',
      area: 'Kakkanad',
      pinCode: '682030',
      locationCoordinates: { type: 'Point', coordinates: [76.357, 10.0159] },
      connectorTypes: ['Type 2 AC', 'Bharat AC-001'],
      supportedVehicles: ['2-Wheeler', '3-Wheeler', '4-Wheeler (Car)'],
      powerKW: 11,
      pricePerKWh: 11,
      operatingHours: {
        openTime: '07:00',
        closeTime: '21:00',
        is24Hours: false,
        daysOpen: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      },
      parkingAvailable: true,
      parkingDetails: 'Open marked EV bay with CCTV coverage',
      chargingPointCount: 2,
      safetyDetails: {
        equipmentType: '11 kW 3-Phase AC Commercial Wallbox',
        chargerBrandModel: 'Delta AC Mini Plus',
        hasDedicatedCircuit: true,
        hasEarthing: true,
        hasRccbOrMcb: true,
        hasWeatherProtection: true,
        hasPropertyPermission: true,
        safetyNotes: 'Inspected by licensed electrical contractor.',
      },
      availabilityStatus: 'available',
      verificationStatus: 'verified',
      isActive: true,
    },
    {
      providerId: providers[1].provider._id,
      facilityName: 'VoltPoint Indiranagar 22kW Hub',
      description:
        'High-capacity 22 kW AC charging bays and one 30 kW CCS2 DC bay at VoltPoint Commercial Plaza with cafe access.',
      facilityType: 'Shop / Commercial',
      address: '2nd Cross, 100 Feet Road, Indiranagar',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      city: 'Bengaluru',
      area: 'Indiranagar',
      pinCode: '560038',
      locationCoordinates: { type: 'Point', coordinates: [77.6412, 12.9719] },
      connectorTypes: ['Type 2 AC', 'CCS2', 'GB/T'],
      supportedVehicles: ['4-Wheeler (Car)', 'SUV', 'Commercial EV'],
      powerKW: 22,
      pricePerKWh: 14,
      operatingHours: {
        openTime: '00:00',
        closeTime: '23:59',
        is24Hours: true,
        daysOpen: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      },
      parkingAvailable: true,
      parkingDetails: '3 dedicated EV bays in basement level B1',
      chargingPointCount: 3,
      safetyDetails: {
        equipmentType: 'Commercial AC 22kW + DC Fast Charger',
        chargerBrandModel: 'Exicom Harmony AC / DC',
        hasDedicatedCircuit: true,
        hasEarthing: true,
        hasRccbOrMcb: true,
        hasWeatherProtection: true,
        hasPropertyPermission: true,
        safetyNotes: 'Fire extinguisher mounted beside bays; emergency stop button active.',
      },
      availabilityStatus: 'available',
      verificationStatus: 'verified',
      isActive: true,
    },
    {
      providerId: providers[1].provider._id,
      facilityName: 'VoltPoint Koramangala Evening Point',
      description:
        'Reliable 7.4 kW AC charger located near Sony World Signal, best suited for evening and overnight top-ups.',
      facilityType: 'Parking Hub',
      address: '80 Feet Road, 4th Block, Koramangala',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      city: 'Bengaluru',
      area: 'Koramangala',
      pinCode: '560034',
      locationCoordinates: { type: 'Point', coordinates: [77.6271, 12.9352] },
      connectorTypes: ['Type 2 AC'],
      supportedVehicles: ['4-Wheeler (Car)', 'SUV'],
      powerKW: 7.4,
      pricePerKWh: 12,
      operatingHours: {
        openTime: '06:00',
        closeTime: '23:30',
        is24Hours: false,
        daysOpen: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      },
      parkingAvailable: true,
      parkingDetails: 'Gated parking with attendant',
      chargingPointCount: 1,
      safetyDetails: {
        equipmentType: '7.4 kW AC Wallbox',
        chargerBrandModel: 'ABB Terra AC Wallbox',
        hasDedicatedCircuit: true,
        hasEarthing: true,
        hasRccbOrMcb: true,
        hasWeatherProtection: true,
        hasPropertyPermission: true,
        safetyNotes: 'Dedicated 32A single-phase line with surge protection.',
      },
      availabilityStatus: 'temporarily_closed',
      verificationStatus: 'verified',
      isActive: true,
    },
    {
      providerId: providers[2].provider._id,
      facilityName: 'EcoSpark Solar Villa Charger',
      description:
        'Daytime rooftop solar-powered EV charging point in peaceful Adyar residential street. Lower tariff during sunny hours.',
      facilityType: 'Residential',
      address: '28 Gandhi Nagar 3rd Main Road, Adyar',
      state: 'Tamil Nadu',
      district: 'Chennai',
      city: 'Chennai',
      area: 'Adyar',
      pinCode: '600020',
      locationCoordinates: { type: 'Point', coordinates: [80.2572, 13.0067] },
      connectorTypes: ['Type 2 AC', '15A / IEC 60309'],
      supportedVehicles: ['2-Wheeler', '3-Wheeler', '4-Wheeler (Car)'],
      powerKW: 7.2,
      pricePerKWh: 9,
      operatingHours: {
        openTime: '07:00',
        closeTime: '20:00',
        is24Hours: false,
        daysOpen: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      },
      parkingAvailable: true,
      parkingDetails: 'Shaded inside compound wall',
      chargingPointCount: 1,
      safetyDetails: {
        equipmentType: '7.2 kW Solar-Integrated EV Wallbox',
        chargerBrandModel: 'Statiq Home AC 7.2',
        hasDedicatedCircuit: true,
        hasEarthing: true,
        hasRccbOrMcb: true,
        hasWeatherProtection: true,
        hasPropertyPermission: true,
        safetyNotes: 'Protected with dual MCB, RCCB, and SPD.',
      },
      availabilityStatus: 'available',
      verificationStatus: 'verified',
      isActive: true,
    },
    {
      providerId: providers[3].provider._id,
      facilityName: 'Sahyadri Hinjewadi Phase 1 Charger',
      description:
        'Office basement 7.4 kW charger currently undergoing platform verification.',
      facilityType: 'Office',
      address: 'Plot 9, Infotech Link Road, Hinjewadi',
      state: 'Maharashtra',
      district: 'Pune',
      city: 'Pune',
      area: 'Hinjewadi',
      pinCode: '411057',
      locationCoordinates: { type: 'Point', coordinates: [73.7389, 18.5913] },
      connectorTypes: ['Type 2 AC'],
      supportedVehicles: ['4-Wheeler (Car)', 'SUV'],
      powerKW: 7.4,
      pricePerKWh: 11,
      operatingHours: {
        openTime: '08:00',
        closeTime: '20:00',
        is24Hours: false,
        daysOpen: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      },
      parkingAvailable: true,
      parkingDetails: 'Basement visitor slot #4',
      chargingPointCount: 1,
      safetyDetails: {
        equipmentType: '7.4 kW AC Wallbox',
        chargerBrandModel: 'Ather / Universal Type 2',
        hasDedicatedCircuit: true,
        hasEarthing: true,
        hasRccbOrMcb: true,
        hasWeatherProtection: true,
        hasPropertyPermission: true,
        safetyNotes: 'Awaiting document verification.',
      },
      availabilityStatus: 'available',
      verificationStatus: 'pending',
      isActive: true,
    },
  ];

  const chargingPoints = [];
  for (const def of cpDefinitions) {
    let cp = await ChargingPoint.findOne({ facilityName: def.facilityName, providerId: def.providerId });
    if (!cp) {
      cp = await ChargingPoint.create(def);
    }
    chargingPoints.push(cp);
  }

  // 5. Completed Booking + Charging Session + Review (real DB records)
  const completedCode = 'CS-SEED-1001';
  let completedBooking = await Booking.findOne({ bookingCode: completedCode });
  if (!completedBooking) {
    const startAt = buildSlotDate('2026-12-20', '10:00');
    const endAt = buildSlotDate('2026-12-20', '13:00');
    completedBooking = await Booking.create({
      bookingCode: completedCode,
      customerId: customer1._id,
      providerId: providers[0].provider._id,
      chargingPointId: chargingPoints[0]._id,
      vehicleDetails: {
        vehicleType: '4-Wheeler (Car)',
        brand: 'Tata',
        model: 'Nexon EV LR',
        registrationNumber: 'KL07CX4021',
        connectorType: 'Type 2 AC',
      },
      bookingDate: '2026-12-20',
      startTime: '10:00',
      endTime: '13:00',
      startAt,
      endAt,
      requestedUnits: 20,
      pricePerKWhSnapshot: chargingPoints[0].pricePerKWh,
      estimatedCost: calculateCost(20, chargingPoints[0].pricePerKWh),
      finalUnits: 18.5,
      finalCost: calculateCost(18.5, chargingPoints[0].pricePerKWh),
      measurementType: 'manual_provider_entry',
      status: 'completed',
      customerNotes: 'Will arrive around 10:00 AM.',
      providerNotes: 'Smooth session, sub-meter reading recorded manually.',
      paymentMethod: 'upi',
      paymentReference: 'UPI635412098712',
      paymentStatus: 'paid',
    });

    await ChargingSession.create({
      bookingId: completedBooking._id,
      chargingPointId: chargingPoints[0]._id,
      customerId: customer1._id,
      providerId: providers[0].provider._id,
      startTime: startAt,
      endTime: endAt,
      consumedUnits: 18.5,
      pricePerKWh: chargingPoints[0].pricePerKWh,
      totalCost: calculateCost(18.5, chargingPoints[0].pricePerKWh),
      measurementType: 'manual_provider_entry',
      status: 'completed',
      notes: 'Manually recorded by provider after charging.',
    });

    await Review.create({
      customerId: customer1._id,
      providerId: providers[0].provider._id,
      chargingPointId: chargingPoints[0]._id,
      bookingId: completedBooking._id,
      rating: 5,
      comment:
        'Clean covered carport right near Lulu Mall. Suresh was very helpful and the 7.4kW wallbox worked reliably throughout my session.',
    });
  }

  const completedCode2 = 'CS-SEED-1002';
  let completedBooking2 = await Booking.findOne({ bookingCode: completedCode2 });
  if (!completedBooking2) {
    const startAt = buildSlotDate('2026-12-22', '14:00');
    const endAt = buildSlotDate('2026-12-22', '16:00');
    completedBooking2 = await Booking.create({
      bookingCode: completedCode2,
      customerId: customer2._id,
      providerId: providers[1].provider._id,
      chargingPointId: chargingPoints[2]._id,
      vehicleDetails: {
        vehicleType: '4-Wheeler (Car)',
        brand: 'MG',
        model: 'ZS EV',
        registrationNumber: 'KA03MN9912',
        connectorType: 'CCS2',
      },
      bookingDate: '2026-12-22',
      startTime: '14:00',
      endTime: '16:00',
      startAt,
      endAt,
      requestedUnits: 25,
      pricePerKWhSnapshot: chargingPoints[2].pricePerKWh,
      estimatedCost: calculateCost(25, chargingPoints[2].pricePerKWh),
      finalUnits: 24,
      finalCost: calculateCost(24, chargingPoints[2].pricePerKWh),
      measurementType: 'manual_provider_entry',
      status: 'completed',
      customerNotes: 'Quick top-up before highway drive.',
      providerNotes: 'Paid via UPI at exit.',
      paymentMethod: 'upi',
      paymentReference: 'UPI992300118822',
      paymentStatus: 'paid',
    });

    await ChargingSession.create({
      bookingId: completedBooking2._id,
      chargingPointId: chargingPoints[2]._id,
      customerId: customer2._id,
      providerId: providers[1].provider._id,
      startTime: startAt,
      endTime: endAt,
      consumedUnits: 24,
      pricePerKWh: chargingPoints[2].pricePerKWh,
      totalCost: calculateCost(24, chargingPoints[2].pricePerKWh),
      measurementType: 'manual_provider_entry',
      status: 'completed',
      notes: 'Fast AC/DC bay session completed.',
    });

    await Review.create({
      customerId: customer2._id,
      providerId: providers[1].provider._id,
      chargingPointId: chargingPoints[2]._id,
      bookingId: completedBooking2._id,
      rating: 5,
      comment:
        'Well-marked basement EV bays and fast charging speed. Great option in Indiranagar when public stations are busy.',
    });
  }

  // Pending booking sample
  const pendingCode = 'CS-SEED-1003';
  const existingPending = await Booking.findOne({ bookingCode: pendingCode });
  if (!existingPending) {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const dateStr = tomorrow.toISOString().slice(0, 10);
    await Booking.create({
      bookingCode: pendingCode,
      customerId: customer1._id,
      providerId: providers[2].provider._id,
      chargingPointId: chargingPoints[4]._id,
      vehicleDetails: {
        vehicleType: '4-Wheeler (Car)',
        brand: 'Tata',
        model: 'Nexon EV LR',
        registrationNumber: 'KL07CX4021',
        connectorType: 'Type 2 AC',
      },
      bookingDate: dateStr,
      startTime: '11:00',
      endTime: '13:30',
      startAt: buildSlotDate(dateStr, '11:00'),
      endAt: buildSlotDate(dateStr, '13:30'),
      requestedUnits: 15,
      pricePerKWhSnapshot: chargingPoints[4].pricePerKWh,
      estimatedCost: calculateCost(15, chargingPoints[4].pricePerKWh),
      status: 'pending',
      customerNotes: 'Driving down from Kochi; need daytime solar top-up.',
      paymentMethod: 'cash',
      paymentStatus: 'unpaid',
    });
  }

  // Recompute average ratings accurately from Review collection
  for (const cp of chargingPoints) {
    const agg = await Review.aggregate([
      { $match: { chargingPointId: cp._id } },
      { $group: { _id: '$chargingPointId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    if (agg.length > 0) {
      cp.averageRating = Math.round(agg[0].avg * 10) / 10;
      cp.reviewCount = agg[0].count;
      await cp.save();
    }
  }

  // Favourite
  await Favourite.updateOne(
    { customerId: customer1._id, chargingPointId: chargingPoints[0]._id },
    { $setOnInsert: { customerId: customer1._id, chargingPointId: chargingPoints[0]._id } },
    { upsert: true }
  );

  // Sample notifications
  const notifCount = await Notification.countDocuments({ userId: customer1._id });
  if (notifCount === 0) {
    await Notification.create([
      {
        userId: customer1._id,
        title: 'Welcome to ChargeShare',
        message: 'Search verified EV charging points by PIN code, area, or city and book your first slot.',
        type: 'system',
      },
      {
        userId: providers[0].user._id,
        title: 'New 5-star Review Received',
        message: 'Arjun Menon rated GreenDrive 7.4kW Carport Wallbox 5/5 stars.',
        type: 'review',
      },
      {
        userId: admin._id,
        title: 'Provider Verification Pending',
        message: 'Sahyadri EV Corner (Pune - 411057) is awaiting verification review.',
        type: 'verification',
      },
    ]);
  }

  // Sample complaint (for testing admin complaint queue)
  const complaintCount = await Complaint.countDocuments();
  if (complaintCount === 0) {
    await Complaint.create({
      customerId: customer2._id,
      providerId: providers[1].provider._id,
      chargingPointId: chargingPoints[3]._id,
      subject: 'Station status update delay',
      description: 'Koramangala point appeared available briefly before being marked temporarily closed.',
      status: 'open',
    });
  }

  console.log('\nSeed completed successfully!');
  console.log('Development Accounts (DO NOT use in production):');
  console.log('  Admin:    admin@chargeshare.dev        / Admin@12345');
  console.log('  Customer: arjun.customer@chargeshare.dev / Customer@12345');
  console.log('  Customer: priya.customer@chargeshare.dev / Customer@12345');
  console.log('  Provider: suresh.provider@chargeshare.dev / Provider@12345');
  console.log('  Provider: ramesh.provider@chargeshare.dev / Provider@12345');
  console.log('  Provider: vikram.provider@chargeshare.dev / Provider@12345 (pending verification)');

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
