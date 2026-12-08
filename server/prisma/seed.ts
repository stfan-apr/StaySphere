import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function isoDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export async function seedDatabase() {
  console.log('Seeding StaySphere database with synthetic campus data...');

  // Clean existing records in dependency order for idempotent re-seeding
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.reminder.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.studyPartnerProfile.deleteMany(),
    prisma.pollVote.deleteMany(),
    prisma.poll.deleteMany(),
    prisma.suggestionVote.deleteMany(),
    prisma.suggestion.deleteMany(),
    prisma.eventRegistration.deleteMany(),
    prisma.event.deleteMany(),
    prisma.safetyConcern.deleteMany(),
    prisma.safetyContact.deleteMany(),
    prisma.ecoReport.deleteMany(),
    prisma.challengeParticipation.deleteMany(),
    prisma.sustainabilityChallenge.deleteMany(),
    prisma.utilityReading.deleteMany(),
    prisma.noticeAcknowledgement.deleteMany(),
    prisma.notice.deleteMany(),
    prisma.marketplaceListing.deleteMany(),
    prisma.lostFoundClaim.deleteMany(),
    prisma.lostFoundItem.deleteMany(),
    prisma.foodFeedback.deleteMany(),
    prisma.mealAttendance.deleteMany(),
    prisma.messMenu.deleteMany(),
    prisma.parcelHistory.deleteMany(),
    prisma.parcel.deleteMany(),
    prisma.complaintStatusHistory.deleteMany(),
    prisma.complaint.deleteMany(),
    prisma.sharedResource.deleteMany(),
    prisma.queueHistory.deleteMany(),
    prisma.queueEntry.deleteMany(),
    prisma.washingMachine.deleteMany(),
    prisma.booking.deleteMany(),
    prisma.facility.deleteMany(),
    prisma.studentProfile.deleteMany(),
    prisma.adminProfile.deleteMany(),
    prisma.staffProfile.deleteMany(),
    prisma.room.deleteMany(),
    prisma.hostelFloor.deleteMany(),
    prisma.hostelBlock.deleteMany(),
    prisma.systemSetting.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const studentHash = await bcrypt.hash('Student@123', 10);
  const adminHash = await bcrypt.hash('Admin@1234', 10);
  const staffHash = await bcrypt.hash('Staff@1234', 10);

  // 1. Blocks, Floors, Rooms
  const blockA = await prisma.hostelBlock.create({
    data: {
      name: 'Cedar Horizon Block',
      code: 'BLK-A',
      wing: 'North Courtyard',
      totalFloors: 3,
      wardenName: 'Dr. Meera Nair',
    },
  });

  const blockB = await prisma.hostelBlock.create({
    data: {
      name: 'Maple Ridge Block',
      code: 'BLK-B',
      wing: 'East Gardens',
      totalFloors: 3,
      wardenName: 'Prof. Arjun Kulkarni',
    },
  });

  const floorA1 = await prisma.hostelFloor.create({ data: { blockId: blockA.id, floorNumber: 1, label: 'Floor 1 (Quiet Study)' } });
  const floorA2 = await prisma.hostelFloor.create({ data: { blockId: blockA.id, floorNumber: 2, label: 'Floor 2 (Main Wing)' } });
  const floorB1 = await prisma.hostelFloor.create({ data: { blockId: blockB.id, floorNumber: 1, label: 'Floor 1 (Freshers Wing)' } });
  const floorB2 = await prisma.hostelFloor.create({ data: { blockId: blockB.id, floorNumber: 2, label: 'Floor 2 (Senior Wing)' } });

  const roomA204 = await prisma.room.create({ data: { floorId: floorA2.id, roomNumber: 'A-204', capacity: 2 } });
  const roomA205 = await prisma.room.create({ data: { floorId: floorA2.id, roomNumber: 'A-205', capacity: 2 } });
  const roomA101 = await prisma.room.create({ data: { floorId: floorA1.id, roomNumber: 'A-101', capacity: 2 } });
  const roomB102 = await prisma.room.create({ data: { floorId: floorB1.id, roomNumber: 'B-102', capacity: 2 } });
  const roomB208 = await prisma.room.create({ data: { floorId: floorB2.id, roomNumber: 'B-208', capacity: 2 } });

  // 2. Users (Students, Admin, Staff)
  const adminUser = await prisma.user.create({
    data: {
      email: 'warden.admin@staysphere.edu',
      passwordHash: adminHash,
      fullName: 'Dr. Meera Nair',
      role: 'ADMIN',
      avatarColor: '#252525',
      adminProfile: {
        create: { title: 'Chief Hostel Administrator', department: 'Student Residential Life' },
      },
    },
  });

  const staff1 = await prisma.user.create({
    data: {
      email: 'ravi.tech@staysphere.edu',
      passwordHash: staffHash,
      fullName: 'Ravi Deshmukh',
      role: 'STAFF',
      avatarColor: '#2E9B70',
      staffProfile: {
        create: {
          staffCode: 'STF-101',
          specialty: 'PLUMBING',
          shift: '08:00 - 17:00',
          contactChannel: 'Maintenance Desk Ext. 204',
        },
      },
    },
  });

  const staff2 = await prisma.user.create({
    data: {
      email: 'kavita.network@staysphere.edu',
      passwordHash: staffHash,
      fullName: 'Kavita Iyer',
      role: 'STAFF',
      avatarColor: '#E9A23B',
      staffProfile: {
        create: {
          staffCode: 'STF-102',
          specialty: 'WIFI',
          shift: '09:00 - 18:00',
          contactChannel: 'Campus IT Helpdesk Ext. 312',
        },
      },
    },
  });

  const aarav = await prisma.user.create({
    data: {
      email: 'aarav.mehta@staysphere.edu',
      passwordHash: studentHash,
      fullName: 'Aarav Mehta',
      role: 'STUDENT',
      avatarColor: '#FF7138',
      studentProfile: {
        create: {
          studentCode: 'STU-2026-041',
          department: 'Computer Science & Engineering',
          yearOfStudy: 2,
          roomId: roomA204.id,
          dietaryPreference: 'VEG',
          bio: 'Sophomore building distributed systems & playing badminton in the evenings.',
        },
      },
    },
  });

  const diya = await prisma.user.create({
    data: {
      email: 'diya.sharma@staysphere.edu',
      passwordHash: studentHash,
      fullName: 'Diya Sharma',
      role: 'STUDENT',
      avatarColor: '#FF936C',
      studentProfile: {
        create: {
          studentCode: 'STU-2026-089',
          department: 'Electronics & Communication',
          yearOfStudy: 3,
          roomId: roomA205.id,
          dietaryPreference: 'VEGAN',
          bio: 'Embedded systems enthusiast & GreenHostel block volunteer.',
        },
      },
    },
  });

  const rohan = await prisma.user.create({
    data: {
      email: 'rohan.verma@staysphere.edu',
      passwordHash: studentHash,
      fullName: 'Rohan Verma',
      role: 'STUDENT',
      avatarColor: '#2E9B70',
      studentProfile: {
        create: {
          studentCode: 'STU-2026-112',
          department: 'Mechanical Engineering',
          yearOfStudy: 1,
          roomId: roomB102.id,
          dietaryPreference: 'NON_VEG',
          bio: 'First-year resident, robotics club member, early morning gym regular.',
        },
      },
    },
  });

  const ananya = await prisma.user.create({
    data: {
      email: 'ananya.rao@staysphere.edu',
      passwordHash: studentHash,
      fullName: 'Ananya Rao',
      role: 'STUDENT',
      avatarColor: '#E9A23B',
      studentProfile: {
        create: {
          studentCode: 'STU-2026-154',
          department: 'Data Science',
          yearOfStudy: 3,
          roomId: roomB208.id,
          dietaryPreference: 'VEG',
          bio: 'Statistics TA and organizer for weekend peer study circles.',
        },
      },
    },
  });

  const kabir = await prisma.user.create({
    data: {
      email: 'kabir.joshi@staysphere.edu',
      passwordHash: studentHash,
      fullName: 'Kabir Joshi',
      role: 'STUDENT',
      avatarColor: '#252525',
      studentProfile: {
        create: {
          studentCode: 'STU-2026-178',
          department: 'Architecture',
          yearOfStudy: 2,
          roomId: roomA101.id,
          dietaryPreference: 'JAIN',
          bio: 'Urban sustainability researcher and chess club coordinator.',
        },
      },
    },
  });

  // 3. System Settings
  await prisma.systemSetting.createMany({
    data: [
      { key: 'LAUNDRY_GRACE_MINUTES', value: '10', description: 'Minutes allowed before a called student is marked no-show' },
      { key: 'COMPLAINT_SLA_HOURS', value: '24', description: 'Default SLA threshold before automatic overdue escalation' },
      { key: 'MAX_ACTIVE_BOOKINGS_PER_STUDENT', value: '3', description: 'Maximum simultaneous upcoming facility bookings per student' },
    ],
  });

  // 4. Facilities & Bookings
  const studyPod = await prisma.facility.create({
    data: {
      name: 'Quiet Study Room 101',
      category: 'STUDY_ROOM',
      location: 'Cedar Horizon — Floor 1',
      description: 'Acoustic study room with whiteboard, power strips, and ergonomic seating.',
      capacity: 10,
      openHour: 6,
      closeHour: 23,
      requiresApproval: false,
      status: 'AVAILABLE',
    },
  });
  const badmintonCourt = await prisma.facility.create({
    data: {
      name: 'Indoor Badminton Court A',
      category: 'SPORTS',
      location: 'Central Recreation Wing',
      description: 'Synthetic wooden-cushion court with LED overhead lighting.',
      capacity: 4,
      openHour: 6,
      closeHour: 22,
      requiresApproval: false,
      status: 'AVAILABLE',
    },
  });
  const gymZone = await prisma.facility.create({
    data: {
      name: 'StayFit Hostel Gym',
      category: 'GYM',
      location: 'Ground Floor Annex',
      description: 'Strength racks, treadmills, rowing machines, and stretching mats.',
      capacity: 15,
      openHour: 5,
      closeHour: 22,
      requiresApproval: false,
      status: 'AVAILABLE',
    },
  });
  const commonLounge = await prisma.facility.create({
    data: {
      name: 'Skyline Common Room',
      category: 'COMMON_ROOM',
      location: 'Maple Ridge — Top Floor',
      description: 'Projector-equipped lounge for club meetups, movie nights, and group work.',
      capacity: 25,
      openHour: 8,
      closeHour: 23,
      requiresApproval: true,
      status: 'AVAILABLE',
    },
  });
  const chessZone = await prisma.facility.create({
    data: {
      name: 'Chess & Indoor Games Lounge',
      category: 'INDOOR_GAMES',
      location: 'Cedar Horizon — Mezzanine',
      description: 'Tournament chess boards, carrom tables, and table tennis.',
      capacity: 12,
      openHour: 7,
      closeHour: 22,
      requiresApproval: false,
      status: 'AVAILABLE',
    },
  });

  const today = isoDateOffset(0);
  const tomorrow = isoDateOffset(1);

  await prisma.booking.createMany({
    data: [
      {
        facilityId: badmintonCourt.id,
        userId: aarav.id,
        date: today,
        startHour: 18,
        endHour: 19,
        purpose: 'Evening doubles practice',
        status: 'CONFIRMED',
      },
      {
        facilityId: studyPod.id,
        userId: aarav.id,
        date: tomorrow,
        startHour: 10,
        endHour: 12,
        purpose: 'Programming Paradigms group review',
        status: 'CONFIRMED',
      },
      {
        facilityId: gymZone.id,
        userId: rohan.id,
        date: today,
        startHour: 7,
        endHour: 8,
        purpose: 'Morning cardio session',
        status: 'COMPLETED',
      },
      {
        facilityId: commonLounge.id,
        userId: diya.id,
        date: tomorrow,
        startHour: 19,
        endHour: 21,
        purpose: 'GreenHostel Eco-Club Briefing',
        status: 'PENDING',
      },
    ],
  });

  // 5. Washing Machines & FairQueue
  const wmA1 = await prisma.washingMachine.create({
    data: { name: 'Washer A1 (Front Load)', blockId: blockA.id, location: 'Block A Utility Bay', status: 'IN_USE', cycleMinutes: 45, graceMinutes: 10 },
  });
  const wmA2 = await prisma.washingMachine.create({
    data: { name: 'Washer A2 (Quick Cycle)', blockId: blockA.id, location: 'Block A Utility Bay', status: 'AVAILABLE', cycleMinutes: 30, graceMinutes: 10 },
  });
  const wmB1 = await prisma.washingMachine.create({
    data: { name: 'Washer B1 (Heavy Duty)', blockId: blockB.id, location: 'Block B Ground Bay', status: 'IN_USE', cycleMinutes: 50, graceMinutes: 10 },
  });
  await prisma.washingMachine.create({
    data: { name: 'Washer B2 (Sensor Wash)', blockId: blockB.id, location: 'Block B Ground Bay', status: 'MAINTENANCE', cycleMinutes: 45, graceMinutes: 10 },
  });

  await prisma.queueEntry.createMany({
    data: [
      { machineId: wmA1.id, userId: diya.id, status: 'ACTIVE', position: 1, startedAt: new Date(Date.now() - 18 * 60000), notes: 'Cycle running' },
      { machineId: wmA1.id, userId: aarav.id, status: 'WAITING', position: 2, joinedAt: new Date(Date.now() - 10 * 60000), notes: 'Delicates load' },
      { machineId: wmA1.id, userId: kabir.id, status: 'WAITING', position: 3, joinedAt: new Date(Date.now() - 4 * 60000), notes: 'Regular cottons' },
      { machineId: wmB1.id, userId: rohan.id, status: 'ACTIVE', position: 1, startedAt: new Date(Date.now() - 25 * 60000) },
      { machineId: wmB1.id, userId: ananya.id, status: 'WAITING', position: 2, joinedAt: new Date(Date.now() - 8 * 60000) },
    ],
  });

  await prisma.queueHistory.createMany({
    data: [
      { machineId: wmA2.id, userId: aarav.id, action: 'COMPLETED', waitMinutes: 15, createdAt: new Date(Date.now() - 86400000) },
      { machineId: wmA1.id, userId: diya.id, action: 'STARTED', waitMinutes: 20, createdAt: new Date(Date.now() - 18 * 60000) },
      { machineId: wmB1.id, userId: rohan.id, action: 'STARTED', waitMinutes: 10, createdAt: new Date(Date.now() - 25 * 60000) },
    ],
  });

  // 6. Shared Resources
  await prisma.sharedResource.createMany({
    data: [
      { name: 'Block A Community Fridge #1', category: 'REFRIGERATOR', blockId: blockA.id, location: 'Floor 2 Pantry', status: 'OPERATIONAL', usageRules: 'Label containers with room number & date. Weekly cleanout on Sundays at 18:00.' },
      { name: 'RO Water Dispenser (Hot/Cold)', category: 'WATER_DISPENSER', blockId: blockA.id, location: 'Floor 2 Corridor', status: 'OPERATIONAL', usageRules: 'Use reusable bottles only. Report low flow immediately.' },
      { name: 'Steam Ironing Station A', category: 'IRONING_STATION', blockId: blockA.id, location: 'Utility Bay', status: 'OPERATIONAL', usageRules: 'Max 20 mins per resident during morning peak (07:00-09:00). Switch off after use.' },
      { name: 'Block B Community Fridge #1', category: 'REFRIGERATOR', blockId: blockB.id, location: 'Floor 1 Pantry', status: 'MAINTENANCE', usageRules: 'Defrosting scheduled today 14:00-16:00.' },
      { name: 'Vacuum & Floor Care Kit', category: 'EQUIPMENT', blockId: blockB.id, location: 'Warden Desk B', status: 'OPERATIONAL', usageRules: 'Sign out with student ID; return within 2 hours.' },
    ],
  });

  // 7. Complaints (HostelPulse)
  const c1 = await prisma.complaint.create({
    data: {
      ticketNumber: 'HP-2026-1042',
      userId: aarav.id,
      category: 'WIFI',
      title: 'Intermittent Wi-Fi packet loss on Block A Floor 2',
      description: 'Signal drops every 20 minutes near rooms A-203 to A-206 during evening hours.',
      location: 'Cedar Horizon Block, Room A-204',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      assignedStaffId: staff2.id,
      internalNotes: 'Access point AP-A2 firmware diagnostics scheduled.',
      slaDueAt: new Date(Date.now() + 14 * 3600000),
      expectedResolutionAt: new Date(Date.now() + 6 * 3600000),
    },
  });
  await prisma.complaintStatusHistory.createMany({
    data: [
      { complaintId: c1.id, fromStatus: null, toStatus: 'OPEN', changedById: aarav.id, note: 'Complaint submitted by resident.' },
      { complaintId: c1.id, fromStatus: 'OPEN', toStatus: 'ASSIGNED', changedById: adminUser.id, note: 'Assigned to Kavita Iyer (IT).' },
      { complaintId: c1.id, fromStatus: 'ASSIGNED', toStatus: 'IN_PROGRESS', changedById: staff2.id, note: 'Inspecting ceiling access point.' },
    ],
  });

  const c2 = await prisma.complaint.create({
    data: {
      ticketNumber: 'HP-2026-1038',
      userId: diya.id,
      category: 'PLUMBING',
      title: 'Slow sink drainage in A-205 washroom',
      description: 'Water pools for 3-4 minutes after turning off the tap.',
      location: 'Cedar Horizon Block, Room A-205',
      priority: 'MEDIUM',
      status: 'RESOLVED',
      assignedStaffId: staff1.id,
      slaDueAt: new Date(Date.now() - 12 * 3600000),
      resolvedAt: new Date(Date.now() - 18 * 3600000),
      rating: 5,
      ratingComment: 'Fixed cleanly the same afternoon!',
    },
  });
  await prisma.complaintStatusHistory.createMany({
    data: [
      { complaintId: c2.id, fromStatus: null, toStatus: 'OPEN', changedById: diya.id, note: 'Ticket opened.' },
      { complaintId: c2.id, fromStatus: 'OPEN', toStatus: 'RESOLVED', changedById: staff1.id, note: 'Cleared trap and verified flow.' },
    ],
  });

  const c3 = await prisma.complaint.create({
    data: {
      ticketNumber: 'HP-2026-1031',
      userId: rohan.id,
      category: 'ELECTRICAL',
      title: 'Corridor study lamp flickering outside B-102',
      description: 'LED fixture flickers continuously after 19:00.',
      location: 'Maple Ridge Block, Floor 1',
      priority: 'HIGH',
      status: 'OPEN',
      slaDueAt: new Date(Date.now() - 4 * 3600000), // Overdue to demonstrate SLA escalation!
      escalated: false,
    },
  });
  await prisma.complaintStatusHistory.create({
    data: { complaintId: c3.id, fromStatus: null, toStatus: 'OPEN', changedById: rohan.id, note: 'Submitted by resident.' },
  });

  // 8. Parcels
  const p1 = await prisma.parcel.create({
    data: {
      trackingCode: 'PKG-88412',
      userId: aarav.id,
      courier: 'BlueDart Express',
      description: 'Medium cardboard box (Technical Textbooks)',
      shelfLocation: 'Rack B, Shelf 3',
      status: 'READY_FOR_PICKUP',
      receivedById: adminUser.id,
      notes: 'Signature required at security lodge.',
    },
  });
  await prisma.parcelHistory.createMany({
    data: [
      { parcelId: p1.id, status: 'ARRIVED', actorId: adminUser.id, note: 'Logged at hostel gatehouse.' },
      { parcelId: p1.id, status: 'READY_FOR_PICKUP', actorId: adminUser.id, note: 'Placed on Rack B, Shelf 3.' },
    ],
  });

  const p2 = await prisma.parcel.create({
    data: {
      trackingCode: 'PKG-88205',
      userId: aarav.id,
      courier: 'IndiaPost Speed',
      description: 'Document envelope',
      shelfLocation: 'Archive Drawer',
      status: 'COLLECTED',
      receivedById: adminUser.id,
      collectedAt: new Date(Date.now() - 2 * 86400000),
    },
  });
  await prisma.parcelHistory.create({
    data: { parcelId: p2.id, status: 'COLLECTED', actorId: aarav.id, note: 'Collected and confirmed by resident.' },
  });

  await prisma.parcel.create({
    data: {
      trackingCode: 'PKG-88490',
      userId: diya.id,
      courier: 'Delhivery',
      description: 'Electronics kit box',
      shelfLocation: 'Rack A, Shelf 1',
      status: 'NOTIFIED',
      receivedById: adminUser.id,
    },
  });

  // 9. Mess Menu, Attendance, Feedback
  const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
  const sampleMeals: Record<string, Record<string, string[]>> = {
    MONDAY: {
      BREAKFAST: ['Masala Poha', 'Boiled Eggs / Sprouts', 'Filter Coffee & Tea', 'Banana'],
      LUNCH: ['Jeera Rice', 'Dal Tadka', 'Aloo Gobhi', 'Whole Wheat Roti', 'Curd'],
      SNACKS: ['Veg Cutlet', 'Mint Chutney', 'Ginger Chai'],
      DINNER: ['Chapati', 'Paneer Butter Masala', 'Mix Veg', 'Steamed Rice', 'Gulab Jamun'],
    },
    TUESDAY: {
      BREAKFAST: ['Idli & Sambar', 'Coconut Chutney', 'Oats Porridge', 'Milk'],
      LUNCH: ['Steamed Rice', 'Rajma Masala', 'Bhindi Fry', 'Phulka', 'Salad'],
      SNACKS: ['Bhel Puri', 'Lemonade'],
      DINNER: ['Garlic Naan / Roti', 'Chana Masala', 'Jeera Aloo', 'Fruit Custard'],
    },
    WEDNESDAY: {
      BREAKFAST: ['Aloo Paratha', 'Curd', 'Fresh Apple', 'Tea / Coffee'],
      LUNCH: ['Veg Pulao', 'Kadhi Pakora', 'Cabbage Peas', 'Roti'],
      SNACKS: ['Samosa', 'Tamarind Chutney', 'Masala Chai'],
      DINNER: ['Roti', 'Kadhai Paneer / Egg Curry', 'Dal Fry', 'Rice'],
    },
    THURSDAY: {
      BREAKFAST: ['Upma', 'Peanut Chutney', 'Bread Toast & Jam', 'Coffee'],
      LUNCH: ['Rice', 'Sambar', 'Poriyal', 'Rasam', 'Chapati', 'Buttermilk'],
      SNACKS: ['Corn Chaat', 'Iced Tea'],
      DINNER: ['Phulka', 'Palak Paneer', 'Moong Dal', 'Kheer'],
    },
    FRIDAY: {
      BREAKFAST: ['Chole Bhature (Baked Option)', 'Pickle', 'Tea / Milk'],
      LUNCH: ['Lemon Rice', 'Dal Makhani', 'Methi Matar', 'Roti'],
      SNACKS: ['Grilled Veg Sandwich', 'Coffee'],
      DINNER: ['Veg Biryani', 'Mirchi Ka Salan', 'Boondi Raita', 'Brownie'],
    },
    SATURDAY: {
      BREAKFAST: ['Masala Dosa', 'Sambar', 'Tomato Chutney', 'Watermelon'],
      LUNCH: ['Rice', 'Toor Dal', 'Baingan Bharta', 'Roti', 'Curd'],
      SNACKS: ['Pakora Platter', 'Chai'],
      DINNER: ['Chapati', 'Malai Kofta', 'Pulao', 'Ice Cream Cup'],
    },
    SUNDAY: {
      BREAKFAST: ['Paneer Bhurji Sandwich', 'Cornflakes & Milk', 'Fresh Juice'],
      LUNCH: ['Special Veg Thali', 'Shahi Paneer', 'Pulao', 'Dal Fry', 'Papad'],
      SNACKS: ['Dhokla', 'Mint Tea'],
      DINNER: ['Light Khichdi', 'Kadhi', 'Roasted Papad', 'Warm Milk'],
    },
  };

  for (const day of days) {
    for (const mealType of ['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER']) {
      await prisma.messMenu.create({
        data: {
          dayOfWeek: day,
          mealType,
          itemsJson: JSON.stringify(sampleMeals[day][mealType]),
          caloriesEst: mealType === 'LUNCH' ? 780 : mealType === 'DINNER' ? 720 : mealType === 'BREAKFAST' ? 520 : 310,
          isSpecial: day === 'SUNDAY' && mealType === 'LUNCH',
        },
      });
    }
  }

  // Historical meal attendance for forecasting
  for (const offset of [-3, -2, -1, 0]) {
    const d = isoDateOffset(offset);
    for (const u of [aarav, diya, rohan, ananya, kabir]) {
      await prisma.mealAttendance.createMany({
        data: [
          { userId: u.id, date: d, mealType: 'BREAKFAST', attending: u.id !== rohan.id || offset !== -1 },
          { userId: u.id, date: d, mealType: 'LUNCH', attending: true },
          { userId: u.id, date: d, mealType: 'DINNER', attending: u.id !== kabir.id || offset !== -2 },
        ],
      });
    }
  }

  await prisma.foodFeedback.createMany({
    data: [
      { userId: aarav.id, date: today, mealType: 'BREAKFAST', rating: 5, comment: 'Fresh poha and hot coffee today!', wasteGramsEst: 15 },
      { userId: diya.id, date: today, mealType: 'LUNCH', rating: 4, comment: 'Dal tadka was great, slightly less salt would be ideal.', wasteGramsEst: 25 },
      { userId: rohan.id, date: isoDateOffset(-1), mealType: 'DINNER', rating: 4, comment: 'Good portion sizes.', wasteGramsEst: 40 },
    ],
  });

  // 10. Lost & Found
  await prisma.lostFoundItem.createMany({
    data: [
      {
        type: 'FOUND',
        title: 'Casio FX-991EX Scientific Calculator',
        category: 'ELECTRONICS',
        description: 'Black Casio calculator with small blue sticker on the back cover.',
        location: 'Quiet Study Room 101',
        itemDate: isoDateOffset(-1),
        status: 'OPEN',
        moderationStatus: 'APPROVED',
        reporterId: diya.id,
      },
      {
        type: 'LOST',
        title: 'Casio Scientific Calculator (Black)',
        category: 'ELECTRONICS',
        description: 'Lost my FX-991EX after study session in Block A first floor.',
        location: 'Quiet Study Room 101',
        itemDate: isoDateOffset(-1),
        status: 'OPEN',
        moderationStatus: 'APPROVED',
        reporterId: aarav.id,
      },
      {
        type: 'FOUND',
        title: 'Navy Blue Insulated Steel Bottle',
        category: 'ESSENTIALS',
        description: '750ml Milton bottle left near Badminton Court bench.',
        location: 'Indoor Badminton Court A',
        itemDate: today,
        status: 'OPEN',
        moderationStatus: 'APPROVED',
        reporterId: rohan.id,
      },
    ],
  });

  // 11. Marketplace
  await prisma.marketplaceListing.createMany({
    data: [
      {
        sellerId: diya.id,
        title: 'Discrete Mathematics & Applications (Rosen, 8th Ed)',
        description: 'Clean hardcover with zero pen marks. Great for Sem 3/4 CS & ECE.',
        category: 'BOOKS',
        listingType: 'SELL',
        priceInr: 450,
        condition: 'LIKE_NEW',
        handoverSpot: 'Cedar Horizon Lobby',
      },
      {
        sellerId: kabir.id,
        title: 'Heavy-Duty Windproof Compact Umbrella',
        description: 'Available to borrow for rainy week commutes; return to A-101.',
        category: 'UMBRELLAS',
        listingType: 'BORROW',
        priceInr: 0,
        condition: 'GOOD',
        handoverSpot: 'Cedar Horizon Reception',
      },
      {
        sellerId: ananya.id,
        title: 'Yonex Nanoray Badminton Racket + 3 Shuttles',
        description: 'Looking to exchange for a good desk lamp or sell.',
        category: 'SPORTS',
        listingType: 'EXCHANGE',
        priceInr: 0,
        condition: 'GOOD',
        handoverSpot: 'Central Recreation Desk',
      },
      {
        sellerId: rohan.id,
        title: 'Engineering Drawing Kit & Mini Drafter',
        description: 'Donating to any first-year student who needs one.',
        category: 'STATIONERY',
        listingType: 'DONATE',
        priceInr: 0,
        condition: 'GOOD',
        handoverSpot: 'Maple Ridge Warden Desk',
      },
    ],
  });

  // 12. Notices & Announcements
  await prisma.notice.createMany({
    data: [
      {
        title: 'Annual Water Tank Sanitization — Block A',
        body: 'Overhead storage tanks in Cedar Horizon Block will undergo scheduled cleaning tomorrow between 10:00 and 13:00. Please store drinking water beforehand.',
        category: 'MAINTENANCE',
        priority: 'HIGH',
        targetScope: 'BLOCK',
        targetBlockId: blockA.id,
        requiresAck: true,
        isEmergency: false,
        authorId: adminUser.id,
      },
      {
        title: 'End-Semester Quiet Hours Policy',
        body: 'From Monday onward, corridor quiet hours begin at 22:30 across all hostel floors. Study Rooms 101 & Mezzanine remain open until 23:00.',
        category: 'IMPORTANT',
        priority: 'NORMAL',
        targetScope: 'ALL',
        requiresAck: false,
        isEmergency: false,
        authorId: adminUser.id,
      },
      {
        title: 'Weekend Sustainability Audit & Bike Tune-Up Camp',
        body: 'Join the GreenHostel volunteers at North Courtyard this Saturday at 09:30 for free cycle servicing and reusable bottle distribution.',
        category: 'EVENT',
        priority: 'NORMAL',
        targetScope: 'ALL',
        requiresAck: false,
        isEmergency: false,
        authorId: adminUser.id,
      },
    ],
  });

  // 13. Sustainability & Utility Readings (clearly tagged VERIFIED_MANUAL vs DEMO_BASELINE)
  await prisma.utilityReading.createMany({
    data: [
      { blockId: blockA.id, utilityType: 'WATER_LITERS', readingValue: 48200, unit: 'Liters', periodLabel: '2026-10', readingDate: '2026-10-31', sourceType: 'DEMO_BASELINE', verifiedById: adminUser.id, notes: 'Synthetic baseline reference for demo comparison' },
      { blockId: blockA.id, utilityType: 'WATER_LITERS', readingValue: 44600, unit: 'Liters', periodLabel: '2026-11', readingDate: '2026-11-30', sourceType: 'VERIFIED_MANUAL', verifiedById: adminUser.id, notes: 'Verified manual main-meter check by Warden office' },
      { blockId: blockB.id, utilityType: 'WATER_LITERS', readingValue: 51400, unit: 'Liters', periodLabel: '2026-10', readingDate: '2026-10-31', sourceType: 'DEMO_BASELINE', verifiedById: adminUser.id, notes: 'Synthetic baseline reference for demo comparison' },
      { blockId: blockB.id, utilityType: 'WATER_LITERS', readingValue: 47900, unit: 'Liters', periodLabel: '2026-11', readingDate: '2026-11-30', sourceType: 'VERIFIED_MANUAL', verifiedById: adminUser.id, notes: 'Verified manual sub-meter reading' },
      { blockId: blockA.id, utilityType: 'ELECTRICITY_KWH', readingValue: 6420, unit: 'kWh', periodLabel: '2026-10', readingDate: '2026-10-31', sourceType: 'DEMO_BASELINE', verifiedById: adminUser.id, notes: 'Synthetic baseline reference' },
      { blockId: blockA.id, utilityType: 'ELECTRICITY_KWH', readingValue: 5890, unit: 'kWh', periodLabel: '2026-11', readingDate: '2026-11-30', sourceType: 'VERIFIED_MANUAL', verifiedById: adminUser.id, notes: 'Verified manual utility board reading' },
      { blockId: blockB.id, utilityType: 'ELECTRICITY_KWH', readingValue: 6810, unit: 'kWh', periodLabel: '2026-10', readingDate: '2026-10-31', sourceType: 'DEMO_BASELINE', verifiedById: adminUser.id, notes: 'Synthetic baseline reference' },
      { blockId: blockB.id, utilityType: 'ELECTRICITY_KWH', readingValue: 6340, unit: 'kWh', periodLabel: '2026-11', readingDate: '2026-11-30', sourceType: 'VERIFIED_MANUAL', verifiedById: adminUser.id, notes: 'Verified manual utility board reading' },
    ],
  });

  const ecoChallenge = await prisma.sustainabilityChallenge.create({
    data: {
      title: 'Zero-Waste Mess Week',
      description: 'Commit to taking only what you can finish at every meal and logging plate waste under 25g.',
      targetMetric: '7 consecutive low-waste meals',
      pointsReward: 120,
      startDate: isoDateOffset(-3),
      endDate: isoDateOffset(4),
      status: 'ACTIVE',
    },
  });
  await prisma.sustainabilityChallenge.create({
    data: {
      title: 'Cold-Wash Laundry Pledge',
      description: 'Run laundry cycles at ambient cold water mode to reduce heater power draw.',
      targetMetric: '3 cold-wash cycles',
      pointsReward: 80,
      startDate: isoDateOffset(-5),
      endDate: isoDateOffset(10),
      status: 'ACTIVE',
    },
  });
  await prisma.challengeParticipation.create({
    data: { challengeId: ecoChallenge.id, userId: aarav.id, progressNotes: 'Day 3 completed with <15g waste.' },
  });

  await prisma.ecoReport.create({
    data: {
      userId: diya.id,
      category: 'LEAKING_TAP',
      location: 'Block A Floor 2 Washbasin #3',
      description: 'Steady drip even when valve is fully closed.',
      status: 'VERIFIED',
    },
  });

  // 14. Safety Contacts (NO fabricated external phone numbers!)
  await prisma.safetyContact.createMany({
    data: [
      {
        roleTitle: 'Chief Hostel Warden',
        name: 'Dr. Meera Nair',
        extensionOrLabel: 'Campus Intercom Ext. 101 (Block A Warden Office)',
        availability: '08:00 - 21:00 Daily + On-Call Escalation',
        location: 'Cedar Horizon Ground Floor',
        verified: true,
        notes: 'Contact for residential emergencies and urgent room access.',
      },
      {
        roleTitle: '24x7 Campus Security Control Desk',
        name: 'University Security Operations',
        extensionOrLabel: 'Campus Intercom Ext. 100 / Main Gate Desk',
        availability: '24/7 Continuous Coverage',
        location: 'Main Campus Gatehouse',
        verified: true,
        notes: 'For immediate physical safety, call local official emergency services directly.',
      },
      {
        roleTitle: 'Campus Health & Medical Centre',
        name: 'Dr. S. Raghavan (Duty Medical Officer)',
        extensionOrLabel: 'Campus Intercom Ext. 108 / Infirmary Reception',
        availability: '24/7 Nurse Triage · Doctor 08:00 - 20:00',
        location: 'West Campus Medical Wing',
        verified: true,
        notes: 'First-aid, fever clinic, and campus ambulance coordination.',
      },
      {
        roleTitle: 'Local Official Emergency Services',
        name: 'Regional Emergency Helpline',
        extensionOrLabel: 'Dial your region official emergency number (e.g. 112 / 911)',
        availability: '24/7 National Emergency Response',
        location: 'External Emergency Dispatch',
        verified: true,
        notes: 'StaySphere is an informational directory and NOT an emergency dispatch service.',
      },
    ],
  });

  // 15. Events, Suggestions, Polls, Study Partners
  const ev1 = await prisma.event.create({
    data: {
      title: 'Inter-Block Badminton Doubles Cup',
      description: 'Friendly knockout tournament across Cedar & Maple blocks. Register with or without a partner.',
      category: 'SPORTS',
      location: 'Indoor Badminton Court A',
      startTime: new Date(Date.now() + 2 * 86400000),
      endTime: new Date(Date.now() + 2 * 86400000 + 3 * 3600000),
      capacity: 32,
      organizerId: adminUser.id,
    },
  });
  await prisma.event.create({
    data: {
      title: 'Algorithms & Systems Peer Study Circle',
      description: 'Collaborative problem solving and whiteboard walkthroughs for upcoming mid-sems.',
      category: 'PEER_LEARNING',
      location: 'Quiet Study Room 101',
      startTime: new Date(Date.now() + 3 * 86400000),
      endTime: new Date(Date.now() + 3 * 86400000 + 2 * 3600000),
      capacity: 15,
      organizerId: ananya.id,
    },
  });
  await prisma.eventRegistration.create({ data: { eventId: ev1.id, userId: aarav.id } });

  const sug1 = await prisma.suggestion.create({
    data: {
      userId: aarav.id,
      title: 'Install motion-sensor LED strips in Block A staircases',
      description: 'Stairwell lights stay on all night; motion sensors would cut electricity waste significantly.',
      category: 'SUSTAINABILITY',
      status: 'PLANNED',
      adminResponse: 'Approved by Estates committee — installation scheduled next month.',
    },
  });
  await prisma.suggestionVote.create({ data: { suggestionId: sug1.id, userId: diya.id, value: 1 } });

  await prisma.poll.create({
    data: {
      question: 'Which Sunday Special Mess Dish should we feature next week?',
      category: 'MESS',
      optionsJson: JSON.stringify(['Chole Bhature + Lassi', 'Hyderabadi Veg Biryani + Raita', 'Masala Dosa Bar', 'Pav Bhaji']),
      closesAt: new Date(Date.now() + 5 * 86400000),
      createdById: adminUser.id,
    },
  });

  await prisma.studyPartnerProfile.createMany({
    data: [
      {
        userId: aarav.id,
        subjects: 'Programming Paradigms, Data Structures, Operating Systems',
        learningInterests: 'TypeScript architecture, functional programming, compiler basics',
        studyMethod: 'PROBLEM_SOLVING',
        helpPreferences: 'Happy to pair-program or review code',
        availability: 'Weekdays 19:30 - 22:00',
        isOptedIn: true,
      },
      {
        userId: ananya.id,
        subjects: 'Probability & Statistics, Machine Learning, Linear Algebra',
        learningInterests: 'Statistical modeling & Python notebooks',
        studyMethod: 'GROUP_DISCUSSION',
        helpPreferences: 'Can help with calculus & stats proofs',
        availability: 'Tue/Thu/Sat 16:00 - 19:00',
        isOptedIn: true,
      },
      {
        userId: diya.id,
        subjects: 'Digital Signal Processing, Embedded C, IoT Systems',
        learningInterests: 'Low-power microcontroller design',
        studyMethod: 'SILENT_CO_STUDY',
        helpPreferences: 'Prefer quiet library/study-room co-working',
        availability: 'Evenings 20:00 - 23:00',
        isOptedIn: true,
      },
    ],
  });

  // 16. Notifications, Reminders, Audit Logs
  await prisma.notification.createMany({
    data: [
      {
        userId: aarav.id,
        title: 'Parcel Ready for Pickup',
        message: 'Your BlueDart Express parcel (PKG-88412) is on Rack B, Shelf 3.',
        category: 'PARCEL',
        link: '/student/parcels',
      },
      {
        userId: aarav.id,
        title: 'Laundry Queue Position #2',
        message: 'You are #2 in queue for Washer A1. Estimated wait: ~27 minutes.',
        category: 'LAUNDRY',
        link: '/student/laundry',
      },
      {
        userId: aarav.id,
        title: 'Complaint Update: HP-2026-1042',
        message: 'Kavita Iyer moved your Wi-Fi ticket to In Progress.',
        category: 'COMPLAINT',
        link: '/student/complaints',
      },
    ],
  });

  await prisma.reminder.createMany({
    data: [
      { userId: aarav.id, title: 'Pick up BlueDart parcel before 20:00', dueAt: new Date(Date.now() + 3 * 3600000), category: 'PARCEL' },
      { userId: aarav.id, title: 'Badminton doubles at Court A', dueAt: new Date(Date.now() + 2 * 3600000), category: 'BOOKING' },
    ],
  });

  await prisma.auditLog.createMany({
    data: [
      {
        actorId: adminUser.id,
        action: 'SYSTEM_SEED_INITIALIZED',
        entityType: 'System',
        entityId: 'seed-v1',
        detailsJson: JSON.stringify({ note: 'Synthetic campus dataset initialized' }),
      },
      {
        actorId: adminUser.id,
        action: 'UTILITY_READING_VERIFIED',
        entityType: 'UtilityReading',
        entityId: blockA.id,
        detailsJson: JSON.stringify({ period: '2026-11', waterLiters: 44600, electricityKwh: 5890 }),
      },
    ],
  });

  console.log('StaySphere database seeded successfully.');
}

const isDirectRun = process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js');

if (isDirectRun) {
  seedDatabase()
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
