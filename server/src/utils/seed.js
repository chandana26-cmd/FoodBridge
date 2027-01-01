import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { Donation } from '../models/Donation.js';
import { Request } from '../models/Request.js';
import { Pickup } from '../models/Pickup.js';
import { Notification } from '../models/Notification.js';
import { AuditLog } from '../models/AuditLog.js';

const hoursFromNow = (h) => new Date(Date.now() + h * 60 * 60 * 1000);
const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);

async function seed() {
  await connectDB(process.env.MONGO_URI);

  console.log('Clearing existing FoodBridge collections...');
  await Promise.all([
    AuditLog.deleteMany({}),
    Notification.deleteMany({}),
    Pickup.deleteMany({}),
    Request.deleteMany({}),
    Donation.deleteMany({}),
    Event.deleteMany({}),
    User.deleteMany({}),
  ]);

  const [adminHash, donorHash, ngoHash] = await Promise.all([
    bcrypt.hash('Admin@123', 10),
    bcrypt.hash('Donor@123', 10),
    bcrypt.hash('Ngo@123', 10),
  ]);

  const admin = await User.create({
    name: 'Platform Admin',
    email: 'admin@foodbridge.org',
    passwordHash: adminHash,
    role: 'admin',
    organizationName: 'FoodBridge HQ',
    phone: '+91 90000 00001',
    address: 'Hyderabad, Telangana',
    location: { city: 'Hyderabad', area: 'HITEC City' },
  });

  // Broad donor examples: restaurant (no event needed!), event organizer, hostel
  const donorRestaurant = await User.create({
    name: 'Vikram Reddy',
    email: 'kitchen@spicegarden.in',
    passwordHash: donorHash,
    role: 'donor',
    donorType: 'restaurant',
    organizationName: 'Spice Garden Kitchen',
    phone: '+91 98480 44556',
    address: 'Banjara Hills Road 12, Hyderabad',
    location: { city: 'Hyderabad', area: 'Banjara Hills' },
  });

  const donorEvent = await User.create({
    name: 'Riya Sharma',
    email: 'organizer@techfest.edu',
    passwordHash: donorHash,
    role: 'donor',
    donorType: 'event_organizer',
    organizationName: 'Deccan Institute of Technology',
    phone: '+91 98480 11223',
    address: 'Gachibowli, Hyderabad',
    location: { city: 'Hyderabad', area: 'Gachibowli' },
  });

  // Additional restaurant donors (direct surplus donations, no event required)
  const extraRestaurants = [
    {
      name: 'Farhan Siddiqui',
      email: 'bawarchi@donor.in',
      organizationName: 'Bawarchi Heritage House',
      phone: '+91 98481 10101',
      address: 'RTC X Roads, Hyderabad',
      city: 'Hyderabad',
      area: 'RTC X Roads',
      food: {
        foodName: 'Hyderabadi Veg Dum Biryani',
        description: 'Aromatic sealed handis left from afternoon lunch service.',
        foodType: 'vegetarian',
        quantity: 90,
        storageInstructions: 'Kept hot in insulated steel handis.',
        allergens: 'Dairy (ghee)',
      },
    },
    {
      name: 'Lakshmi Nair',
      email: 'southernspice@donor.in',
      organizationName: 'Southern Spice Cafe',
      phone: '+91 98482 20202',
      address: 'Hitec City Main Rd, Madhapur, Hyderabad',
      city: 'Hyderabad',
      area: 'Madhapur',
      food: {
        foodName: 'Idli, Vada & Sambar Breakfast Boxes',
        description: 'Individually packed morning tiffin surplus.',
        foodType: 'vegetarian',
        quantity: 45,
        storageInstructions: 'Sealed food-grade boxes, keep warm.',
        allergens: 'None specified',
      },
    },
    {
      name: 'Kabir Rao',
      email: 'oliveleaf@donor.in',
      organizationName: 'Olive Leaf Bistro',
      phone: '+91 98451 30303',
      address: '80 Feet Rd, Koramangala, Bengaluru',
      city: 'Bengaluru',
      area: 'Koramangala',
      food: {
        foodName: 'Mediterranean Salad & Pita Bowls',
        description: 'Freshly tossed chickpea, hummus, and roasted veggie bowls.',
        foodType: 'vegan',
        quantity: 35,
        storageInstructions: 'Refrigerated in chilled trays.',
        allergens: 'Gluten (pita), Sesame',
      },
    },
    {
      name: 'Harpreet Singh',
      email: 'royaltandoor@donor.in',
      organizationName: 'Royal Tandoor Express',
      phone: '+91 98483 40404',
      address: 'Botanical Garden Rd, Kondapur, Hyderabad',
      city: 'Hyderabad',
      area: 'Kondapur',
      food: {
        foodName: 'Butter Chicken & Naan Family Packs',
        description: 'Surplus packaged trays from dinner rush.',
        foodType: 'non-vegetarian',
        quantity: 70,
        storageInstructions: 'Keep above 60°C until served.',
        allergens: 'Dairy, Gluten, Nuts',
      },
    },
    {
      name: 'Meenakshi Sundaram',
      email: 'annapurna@donor.in',
      organizationName: 'Annapurna Tiffin Center',
      phone: '+91 94441 50505',
      address: 'Pondy Bazaar, T. Nagar, Chennai',
      city: 'Chennai',
      area: 'T. Nagar',
      food: {
        foodName: 'Curd Rice & Lemon Rice Lunch Packs',
        description: 'Hygienically packed South Indian lunch combos.',
        foodType: 'vegetarian',
        quantity: 55,
        storageInstructions: 'Cool dry insulated crates.',
        allergens: 'Dairy (curd), Peanuts',
      },
    },
    {
      name: 'Zoya Merchant',
      email: 'deccanbake@donor.in',
      organizationName: 'Deccan Bakehouse',
      phone: '+91 98484 60606',
      address: 'Road 45, Jubilee Hills, Hyderabad',
      city: 'Hyderabad',
      area: 'Jubilee Hills',
      food: {
        foodName: 'Assorted Bread Loaves & Sandwiches',
        description: 'Same-day unsold whole wheat loaves and veggie sandwiches.',
        foodType: 'vegetarian',
        quantity: 40,
        storageInstructions: 'Room temperature sealed bags.',
        allergens: 'Gluten, Dairy',
      },
    },
  ];

  for (const r of extraRestaurants) {
    const restUser = await User.create({
      name: r.name,
      email: r.email,
      passwordHash: donorHash,
      role: 'donor',
      donorType: 'restaurant',
      organizationName: r.organizationName,
      phone: r.phone,
      address: r.address,
      location: { city: r.city, area: r.area },
    });

    await Donation.create({
      eventId: null,
      donorId: restUser._id,
      foodName: r.food.foodName,
      description: r.food.description,
      foodType: r.food.foodType,
      quantity: r.food.quantity,
      unit: 'servings',
      preparedAt: hoursFromNow(-1),
      pickupDeadline: hoursFromNow(7),
      location: r.address,
      city: r.city,
      area: r.area,
      pickupInstructions: `Ask for ${r.name} at the restaurant dispatch counter.`,
      foodSafety: {
        storageInstructions: r.food.storageInstructions,
        allergens: r.food.allergens,
        bestBefore: hoursFromNow(7),
        donorConfirmedFresh: true,
      },
      status: 'available',
      statusHistory: [
        {
          status: 'available',
          changedBy: restUser._id,
          note: 'Direct surplus restaurant donation published',
          changedAt: hoursFromNow(-1),
        },
      ],
    });
  }

  const ngoVerified1 = await User.create({
    name: 'Green Hope Foundation',
    email: 'greenhope@ngo.org',
    passwordHash: ngoHash,
    role: 'ngo',
    organizationName: 'Green Hope Foundation',
    phone: '+91 97001 22334',
    address: 'Madhapur, Hyderabad',
    location: { city: 'Hyderabad', area: 'Madhapur' },
    ngoVerification: {
      status: 'verified',
      registrationNumber: 'NGO-TS-2021-4821',
      description: 'Daily community kitchen serving shelter homes and migrant workers.',
      capacity: 250,
      submittedAt: daysAgo(30),
      reviewedBy: admin._id,
      reviewedAt: daysAgo(28),
      rejectionReason: null,
    },
  });

  const ngoVerified2 = await User.create({
    name: 'Annadaan Seva Trust',
    email: 'annadaan@ngo.org',
    passwordHash: ngoHash,
    role: 'ngo',
    organizationName: 'Annadaan Seva Trust',
    phone: '+91 97002 55667',
    address: 'Secunderabad, Telangana',
    location: { city: 'Hyderabad', area: 'Secunderabad' },
    ngoVerification: {
      status: 'verified',
      registrationNumber: 'NGO-TS-2019-1094',
      description: 'Meal redistribution network covering 8 orphanages and elder-care homes.',
      capacity: 180,
      submittedAt: daysAgo(45),
      reviewedBy: admin._id,
      reviewedAt: daysAgo(42),
      rejectionReason: null,
    },
  });

  await User.create({
    name: 'CareMeals Collective',
    email: 'caremeals@ngo.org',
    passwordHash: ngoHash,
    role: 'ngo',
    organizationName: 'CareMeals Collective',
    phone: '+91 97003 77889',
    address: 'Kondapur, Hyderabad',
    location: { city: 'Hyderabad', area: 'Kondapur' },
    ngoVerification: {
      status: 'pending',
      registrationNumber: 'NGO-TS-2025-8832',
      description: 'Student-led surplus food rescue group delivering meals across West Hyderabad.',
      capacity: 100,
      submittedAt: daysAgo(1),
    },
  });

  await User.create({
    name: 'HelpHands Initiative',
    email: 'helphands@ngo.org',
    passwordHash: ngoHash,
    role: 'ngo',
    organizationName: 'HelpHands Initiative',
    phone: '+91 97004 99001',
    address: 'LB Nagar, Hyderabad',
    location: { city: 'Hyderabad', area: 'LB Nagar' },
    ngoVerification: {
      status: 'rejected',
      registrationNumber: 'PENDING-TEMP-09',
      description: 'Temporary volunteer group assisting weekend food drives.',
      capacity: 60,
      submittedAt: daysAgo(6),
      reviewedBy: admin._id,
      reviewedAt: daysAgo(4),
      rejectionReason:
        'Registration number appears temporary. Please submit your official government NGO registration ID.',
    },
  });

  // Additional NGOs for a richer verification queue and city diversity
  await User.insertMany([
    {
      name: 'Asha Food Rescue',
      email: 'asha@ngo.org',
      passwordHash: ngoHash,
      role: 'ngo',
      organizationName: 'Asha Food Rescue',
      phone: '+91 97005 11223',
      address: 'Road 36, Jubilee Hills, Hyderabad',
      location: { city: 'Hyderabad', area: 'Jubilee Hills' },
      ngoVerification: {
        status: 'verified',
        registrationNumber: 'NGO-TS-2020-3105',
        description: 'Rescuing banquet and hotel surplus meals for night shelters.',
        capacity: 220,
        submittedAt: daysAgo(40),
        reviewedBy: admin._id,
        reviewedAt: daysAgo(37),
        rejectionReason: null,
      },
    },
    {
      name: 'SevaBhojan Trust',
      email: 'sevabhojan@ngo.org',
      passwordHash: ngoHash,
      role: 'ngo',
      organizationName: 'SevaBhojan Trust',
      phone: '+91 97006 22334',
      address: 'SR Nagar Main Rd, Ameerpet, Hyderabad',
      location: { city: 'Hyderabad', area: 'Ameerpet' },
      ngoVerification: {
        status: 'verified',
        registrationNumber: 'NGO-TS-2022-6712',
        description: 'Serving daily hot meals to hospital patient attendants and seniors.',
        capacity: 160,
        submittedAt: daysAgo(25),
        reviewedBy: admin._id,
        reviewedAt: daysAgo(22),
        rejectionReason: null,
      },
    },
    {
      name: 'NourishHands Foundation',
      email: 'nourishhands@ngo.org',
      passwordHash: ngoHash,
      role: 'ngo',
      organizationName: 'NourishHands Foundation',
      phone: '+91 98450 77881',
      address: '100 Feet Rd, Indiranagar, Bengaluru',
      location: { city: 'Bengaluru', area: 'Indiranagar' },
      ngoVerification: {
        status: 'verified',
        registrationNumber: 'NGO-KA-2018-9042',
        description: 'Refrigerated van fleet redistributing corporate and event surplus.',
        capacity: 300,
        submittedAt: daysAgo(50),
        reviewedBy: admin._id,
        reviewedAt: daysAgo(48),
        rejectionReason: null,
      },
    },
    {
      name: 'Roti Bank Hyderabad',
      email: 'rotibank@ngo.org',
      passwordHash: ngoHash,
      role: 'ngo',
      organizationName: 'Roti Bank Hyderabad',
      phone: '+91 97007 33445',
      address: 'KPHB Phase 3, Kukatpally, Hyderabad',
      location: { city: 'Hyderabad', area: 'Kukatpally' },
      ngoVerification: {
        status: 'pending',
        registrationNumber: 'NGO-TS-2025-9120',
        description: 'Evening food collection network covering hostels and messes.',
        capacity: 140,
        submittedAt: daysAgo(2),
      },
    },
    {
      name: 'KindKitchen Collective',
      email: 'kindkitchen@ngo.org',
      passwordHash: ngoHash,
      role: 'ngo',
      organizationName: 'KindKitchen Collective',
      phone: '+91 94440 55662',
      address: 'LB Road, Adyar, Chennai',
      location: { city: 'Chennai', area: 'Adyar' },
      ngoVerification: {
        status: 'pending',
        registrationNumber: 'NGO-TN-2025-4418',
        description: 'Volunteer chefs redistributing excess catering and bakery items.',
        capacity: 120,
        submittedAt: daysAgo(1),
      },
    },
    {
      name: 'QuickMeal Volunteers',
      email: 'quickmeal@ngo.org',
      passwordHash: ngoHash,
      role: 'ngo',
      organizationName: 'QuickMeal Volunteers',
      phone: '+91 97008 44556',
      address: 'Uppal Ring Road, Hyderabad',
      location: { city: 'Hyderabad', area: 'Uppal' },
      ngoVerification: {
        status: 'rejected',
        registrationNumber: 'UNVERIFIED-2026-04',
        description: 'Informal weekend meal distribution group.',
        capacity: 50,
        submittedAt: daysAgo(5),
        reviewedBy: admin._id,
        reviewedAt: daysAgo(3),
        rejectionReason: 'Proof of registered trust/society certificate not provided.',
      },
    },
  ]);

  // Optional event (for event_organizer donor)
  const techFest = await Event.create({
    title: 'College Tech Fest 2026',
    description: 'Annual technical symposium with 500 student attendees and catering.',
    organizerId: donorEvent._id,
    eventDate: hoursFromNow(2),
    location: 'DIT Main Auditorium, Gachibowli',
    expectedAttendees: 500,
  });

  // 1. Direct Restaurant Donation (eventId = null!) — available
  await Donation.create({
    eventId: null,
    donorId: donorRestaurant._id,
    foodName: 'Daily Buffet Dal Tadka & Jeera Rice',
    description: 'Freshly prepared surplus trays from lunch buffet service (no event needed).',
    foodType: 'vegetarian',
    quantity: 60,
    unit: 'servings',
    preparedAt: hoursFromNow(-1),
    pickupDeadline: hoursFromNow(6),
    location: 'Spice Garden Kitchen Rear Gate, Banjara Hills',
    city: 'Hyderabad',
    area: 'Banjara Hills',
    pickupInstructions: 'Ask for Chef Vikram at the kitchen dispatch window.',
    foodSafety: {
      storageInstructions: 'Kept hot in sealed stainless steel containers.',
      allergens: 'Ghee / Dairy',
      bestBefore: hoursFromNow(6),
      handlingNotes: 'Consume or refrigerate within 3 hours of pickup.',
      donorConfirmedFresh: true,
    },
    status: 'available',
    statusHistory: [
      { status: 'available', changedBy: donorRestaurant._id, note: 'Direct surplus donation published', changedAt: hoursFromNow(-1) },
    ],
  });

  // 2. Event-linked Donation with 2 pending NGO requests (Case 2 demo!)
  const dRequested = await Donation.create({
    eventId: techFest._id,
    donorId: donorEvent._id,
    foodName: 'Vegetable Pulao & Raita Boxes',
    description: 'Individually sealed meal boxes from afternoon seminar.',
    foodType: 'vegetarian',
    quantity: 100,
    unit: 'servings',
    preparedAt: hoursFromNow(-2),
    pickupDeadline: hoursFromNow(7),
    location: 'DIT Main Auditorium, Gate 2',
    city: 'Hyderabad',
    area: 'Gachibowli',
    pickupInstructions: 'Call Riya 10 minutes before arrival.',
    foodSafety: {
      storageInstructions: 'Insulated hot-cases.',
      allergens: 'Dairy (raita)',
      bestBefore: hoursFromNow(7),
      donorConfirmedFresh: true,
    },
    status: 'requested',
    statusHistory: [
      { status: 'available', changedBy: donorEvent._id, note: 'Published (linked to College Tech Fest)', changedAt: hoursFromNow(-2) },
      { status: 'requested', changedBy: ngoVerified1._id, note: 'New NGO request received', changedAt: hoursFromNow(-1) },
    ],
  });

  await Request.create({
    donationId: dRequested._id,
    ngoId: ngoVerified1._id,
    donorId: donorEvent._id,
    requestedQuantity: 60,
    note: 'Can pick up with our insulated van within 30 minutes.',
    status: 'pending',
    statusHistory: [
      { status: 'pending', changedBy: ngoVerified1._id, note: 'Requested 60 servings', changedAt: hoursFromNow(-1) },
    ],
  });

  await Request.create({
    donationId: dRequested._id,
    ngoId: ngoVerified2._id,
    donorId: donorEvent._id,
    requestedQuantity: 50,
    note: 'Serving evening meal at Secunderabad shelter.',
    status: 'pending',
    statusHistory: [
      { status: 'pending', changedBy: ngoVerified2._id, note: 'Requested 50 servings', changedAt: hoursFromNow(-0.5) },
    ],
  });

  // 3. Approved donation + scheduled Pickup record
  const dApproved = await Donation.create({
    eventId: null,
    donorId: donorRestaurant._id,
    foodName: 'Grilled Paneer Wrap Platters',
    description: 'Individually wrapped surplus evening snack boxes.',
    foodType: 'vegetarian',
    quantity: 50,
    unit: 'servings',
    preparedAt: hoursFromNow(-1.5),
    pickupDeadline: hoursFromNow(4),
    location: 'Spice Garden Kitchen, Banjara Hills',
    city: 'Hyderabad',
    area: 'Banjara Hills',
    foodSafety: {
      storageInstructions: 'Chilled trays.',
      allergens: 'Gluten, Dairy',
      bestBefore: hoursFromNow(4),
      donorConfirmedFresh: true,
    },
    status: 'approved',
    statusHistory: [
      { status: 'available', changedBy: donorRestaurant._id, note: 'Published', changedAt: hoursFromNow(-1.5) },
      { status: 'approved', changedBy: donorRestaurant._id, note: 'Approved Annadaan Seva Trust', changedAt: hoursFromNow(-0.8) },
    ],
  });

  const reqApproved = await Request.create({
    donationId: dApproved._id,
    ngoId: ngoVerified2._id,
    donorId: donorRestaurant._id,
    requestedQuantity: 45,
    note: 'Volunteer team confirmed.',
    status: 'approved',
    approvedAt: hoursFromNow(-0.8),
    statusHistory: [
      { status: 'pending', changedBy: ngoVerified2._id, note: 'Requested 45 servings', changedAt: hoursFromNow(-1.2) },
      { status: 'approved', changedBy: donorRestaurant._id, note: 'Approved', changedAt: hoursFromNow(-0.8) },
    ],
  });
  dApproved.approvedRequestId = reqApproved._id;
  await dApproved.save();

  await Pickup.create({
    donationId: dApproved._id,
    requestId: reqApproved._id,
    donorId: donorRestaurant._id,
    ngoId: ngoVerified2._id,
    scheduledPickupTime: hoursFromNow(1),
    pickupLocation: dApproved.location,
    contactName: 'Suresh (Volunteer Lead)',
    contactPhone: ngoVerified2.phone,
    vehicleInfo: 'White Van TS-09-FB-1024',
    status: 'scheduled',
    statusHistory: [
      { status: 'scheduled', changedBy: ngoVerified2._id, note: 'Scheduled pickup within 1 hour', changedAt: hoursFromNow(-0.5) },
    ],
  });

  // 4-5. Completed + Distributed donations (impact metrics + distribution proof!)
  const completedItems = [
    {
      donor: donorEvent,
      ngo: ngoVerified1,
      eventId: techFest._id,
      foodName: 'South Indian Dinner Meals',
      foodType: 'vegetarian',
      postedQty: 140,
      claimedQty: 120,
      beneficiaries: 118,
      completedDate: daysAgo(4),
    },
    {
      donor: donorRestaurant,
      ngo: ngoVerified2,
      eventId: null,
      foodName: 'Fresh Salad & Millet Bowls',
      foodType: 'vegan',
      postedQty: 80,
      claimedQty: 75,
      beneficiaries: 75,
      completedDate: daysAgo(1),
    },
  ];

  for (const item of completedItems) {
    const don = await Donation.create({
      eventId: item.eventId,
      donorId: item.donor._id,
      foodName: item.foodName,
      description: 'Successfully rescued and distributed surplus meals.',
      foodType: item.foodType,
      quantity: item.postedQty,
      unit: 'servings',
      preparedAt: new Date(item.completedDate.getTime() - 4 * 3600000),
      pickupDeadline: new Date(item.completedDate.getTime() + 2 * 3600000),
      location: item.donor.address,
      city: 'Hyderabad',
      area: item.donor.location.area,
      foodSafety: { storageInstructions: 'Thermal transport', allergens: 'None', donorConfirmedFresh: true },
      status: 'completed',
      statusHistory: [
        { status: 'available', changedBy: item.donor._id, note: 'Published', changedAt: new Date(item.completedDate.getTime() - 4 * 3600000) },
        { status: 'completed', changedBy: item.donor._id, note: 'Handover confirmed', changedAt: item.completedDate },
      ],
    });

    const reqDoc = await Request.create({
      donationId: don._id,
      ngoId: item.ngo._id,
      donorId: item.donor._id,
      requestedQuantity: item.claimedQty,
      status: 'completed',
      approvedAt: new Date(item.completedDate.getTime() - 2 * 3600000),
      collectedAt: new Date(item.completedDate.getTime() - 1 * 3600000),
      completedAt: item.completedDate,
      statusHistory: [
        { status: 'completed', changedBy: item.donor._id, note: 'Handover completed', changedAt: item.completedDate },
      ],
    });
    don.approvedRequestId = reqDoc._id;
    await don.save();

    await Pickup.create({
      donationId: don._id,
      requestId: reqDoc._id,
      donorId: item.donor._id,
      ngoId: item.ngo._id,
      scheduledPickupTime: new Date(item.completedDate.getTime() - 1.5 * 3600000),
      pickupLocation: item.donor.address,
      status: 'distributed',
      collectedAt: new Date(item.completedDate.getTime() - 1 * 3600000),
      handoverConfirmedAt: item.completedDate,
      distributedAt: new Date(item.completedDate.getTime() + 1 * 3600000),
      beneficiariesCount: item.beneficiaries,
      distributionNotes: 'Delivered safely to local shelter residents.',
    });
  }

  // 6. Expired donation (audit log + conditional auto-reject)
  const dExpired = await Donation.create({
    eventId: null,
    donorId: donorRestaurant._id,
    foodName: 'Evening Bakery Pastries & Puffs',
    description: 'Unsold café pastries.',
    foodType: 'vegetarian',
    quantity: 40,
    unit: 'servings',
    preparedAt: daysAgo(2),
    pickupDeadline: daysAgo(1),
    location: 'Spice Garden Café Counter',
    city: 'Hyderabad',
    area: 'Banjara Hills',
    foodSafety: { storageInstructions: 'Room temperature', allergens: 'Gluten, Dairy', donorConfirmedFresh: true },
    status: 'expired',
    statusHistory: [
      { status: 'available', changedBy: donorRestaurant._id, note: 'Published', changedAt: daysAgo(2) },
      { status: 'expired', changedBy: null, note: 'Pickup deadline passed', changedAt: daysAgo(1) },
    ],
  });

  await Request.create({
    donationId: dExpired._id,
    ngoId: ngoVerified2._id,
    donorId: donorRestaurant._id,
    requestedQuantity: 35,
    status: 'rejected',
    autoRejected: true,
    rejectionReason: 'Criteria failed: pickup deadline has passed',
    statusHistory: [
      { status: 'pending', changedBy: ngoVerified2._id, note: 'Requested 35 servings', changedAt: new Date(daysAgo(1).getTime() - 3600000) },
      { status: 'rejected', changedBy: null, note: 'Criteria failed: pickup deadline has passed', changedAt: daysAgo(1) },
    ],
  });

  await Notification.insertMany([
    {
      userId: donorEvent._id,
      type: 'request_received',
      title: '2 Pending Requests',
      message: 'Green Hope Foundation and Annadaan Seva Trust requested "Vegetable Pulao & Raita Boxes".',
      relatedModel: 'Donation',
      relatedId: dRequested._id,
    },
    {
      userId: ngoVerified2._id,
      type: 'pickup_scheduled',
      title: 'Upcoming Pickup Scheduled',
      message: 'Pickup for "Grilled Paneer Wrap Platters" is scheduled in 1 hour.',
      relatedModel: 'Donation',
      relatedId: dApproved._id,
    },
    {
      userId: donorRestaurant._id,
      type: 'donation_expired',
      title: 'Donation Expired',
      message: '"Evening Bakery Pastries & Puffs" expired past its pickup deadline and is logged for review.',
      relatedModel: 'Donation',
      relatedId: dExpired._id,
    },
  ]);

  await AuditLog.insertMany([
    {
      actorId: admin._id,
      actorRole: 'admin',
      action: 'NGO_VERIFIED',
      targetModel: 'User',
      targetId: ngoVerified1._id,
      summary: 'Admin verified NGO "Green Hope Foundation"',
    },
    {
      actorRole: 'system',
      action: 'DONATION_EXPIRED',
      targetModel: 'Donation',
      targetId: dExpired._id,
      summary: 'Donation "Evening Bakery Pastries & Puffs" expired past pickup deadline',
    },
  ]);

  console.log('FoodBridge seed complete (6 collections populated)!');
  console.log('Admin:             admin@foodbridge.org       / Admin@123');
  console.log('Donor (Restaurant): kitchen@spicegarden.in    / Donor@123');
  console.log('Donor (Event):     organizer@techfest.edu     / Donor@123');
  console.log('NGO (Verified 1):  greenhope@ngo.org          / Ngo@123');
  console.log('NGO (Verified 2):  annadaan@ngo.org           / Ngo@123');
  console.log('NGO (Pending):     caremeals@ngo.org          / Ngo@123');
  console.log('NGO (Rejected):    helphands@ngo.org          / Ngo@123');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
