const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('@next/env').loadEnvConfig(process.cwd());

const MONGODB_URI = process.env.MONGODB_URI;
const isProduction = process.env.NODE_ENV === 'production';
const ADMIN_NAME = process.env.ADMIN_NAME || 'GrievanceGo Admin';
const ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL ||
  (isProduction ? '' : 'admin@grievancego.in')
).trim().toLowerCase();
const ADMIN_PASSWORD =
  process.env.ADMIN_PASSWORD ||
  (isProduction ? '' : 'Admin@123');

if (!MONGODB_URI) {
  throw new Error('MONGODB_URI is required');
}
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required');
}
if (isProduction && ADMIN_PASSWORD.length < 12) {
  throw new Error('ADMIN_PASSWORD must be at least 12 characters in production');
}

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, required: true, default: 'admin' },
  },
  { timestamps: true }
);

const complaintSchema = new mongoose.Schema(
  {
    trackingId: { type: String, required: true, unique: true },
    citizenName: { type: String, required: true },
    email: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    location: { type: String, required: true },
    department: { type: String, required: true },
    category: { type: String, required: true },
    sentiment: {
      type: String,
      enum: ['Positive', 'Neutral', 'Negative', 'Urgent'],
      required: true,
    },
    keywords: [String],
    priorityScore: { type: Number, min: 1, max: 100, required: true },
    priorityLevel: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      required: true,
    },
    expectedSla: {
      type: String,
      enum: ['24 hours', '48 hours', '5 days', '7 days'],
      required: true,
    },
    adminReply: String,
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Resolved'],
      required: true,
    },
    name: String,
    address: String,
    priority: String,
    dateFiled: Date,
  },
  { timestamps: true }
);

const AdminUser = mongoose.models.AdminUser || mongoose.model('AdminUser', adminSchema);
const Complaint = mongoose.models.Complaint || mongoose.model('Complaint', complaintSchema);

const seedYear = new Date().getFullYear();
const complaints = [
  {
    citizenName: 'Ananya Rao',
    email: 'ananya.rao@example.in',
    title: 'Overflowing garbage near the market',
    description: 'Garbage has not been collected for four days near the central market, causing a health concern.',
    location: 'Central Market, Bengaluru',
    category: 'Service Delivery',
    sentiment: 'Urgent',
    keywords: ['garbage', 'collection', 'health'],
    priorityScore: 92,
    priorityLevel: 'Critical',
    status: 'In Progress',
    department: 'Sanitation',
    expectedSla: '24 hours',
  },
  {
    citizenName: 'Rohan Kulkarni',
    email: 'rohan.k@example.in',
    title: 'Deep pothole on the school road',
    description: 'A deep pothole on the road outside the government school is causing vehicles to swerve.',
    location: 'Government School Road, Mysuru',
    category: 'Infrastructure',
    sentiment: 'Negative',
    keywords: ['pothole', 'road', 'school'],
    priorityScore: 78,
    priorityLevel: 'High',
    status: 'In Progress',
    department: 'Roads & Public Works',
    expectedSla: '48 hours',
  },
  {
    citizenName: 'Meera Nair',
    email: 'meera.nair@example.in',
    title: 'Delayed income certificate',
    description: 'My income certificate application has been pending for three weeks despite submitting all documents.',
    location: 'Ward 12 Revenue Office, Kochi',
    category: 'Delay in Services',
    sentiment: 'Negative',
    keywords: ['income certificate', 'delay', 'application'],
    priorityScore: 57,
    priorityLevel: 'Medium',
    status: 'Pending',
    department: 'General Civic Services',
    expectedSla: '5 days',
  },
  {
    citizenName: 'Sanjay Patil',
    email: 'sanjay.patil@example.in',
    title: 'Irregular water supply',
    description: 'Water supply to our apartment has stopped each evening for the past week.',
    location: 'Shivaji Nagar, Pune',
    category: 'Service Delivery',
    sentiment: 'Negative',
    keywords: ['water', 'supply', 'apartment'],
    priorityScore: 83,
    priorityLevel: 'Critical',
    status: 'Pending',
    department: 'Water Supply',
    expectedSla: '24 hours',
  },
  {
    citizenName: 'Fatima Sheikh',
    email: 'fatima.s@example.in',
    title: 'Street light not working',
    description: 'The street light at the junction has been out for several nights, making the area difficult to cross safely.',
    location: 'Lake View Junction, Hyderabad',
    category: 'Infrastructure',
    sentiment: 'Neutral',
    keywords: ['street light', 'junction', 'safety'],
    priorityScore: 48,
    priorityLevel: 'Medium',
    status: 'Resolved',
    department: 'Roads & Public Works',
    expectedSla: '5 days',
    adminReply: 'The street light has been repaired and checked by the maintenance team.',
  },
  {
    citizenName: 'Vikram Das',
    email: 'vikram.das@example.in',
    title: 'Incorrect electricity bill',
    description: 'The latest municipal electricity bill is much higher than our recorded usage.',
    location: 'Ballygunge, Kolkata',
    category: 'Billing Problems',
    sentiment: 'Negative',
    keywords: ['bill', 'electricity', 'billing'],
    priorityScore: 35,
    priorityLevel: 'Medium',
    status: 'In Progress',
    department: 'Electricity',
    expectedSla: '5 days',
  },
  {
    citizenName: 'Lakshmi Iyer',
    email: 'lakshmi.iyer@example.in',
    title: 'Broken handrail at the public clinic',
    description: 'The entrance ramp handrail at the ward clinic is loose and needs repair for patient safety.',
    location: 'Ward 4 Public Clinic, Chennai',
    category: 'Quality Issues',
    sentiment: 'Urgent',
    keywords: ['clinic', 'handrail', 'patient safety'],
    priorityScore: 89,
    priorityLevel: 'Critical',
    status: 'In Progress',
    department: 'Healthcare',
    expectedSla: '24 hours',
  },
  {
    citizenName: 'Arjun Singh',
    email: 'arjun.singh@example.in',
    title: 'School scholarship payment pending',
    description: 'The scholarship payment for eligible students has not arrived for the current term.',
    location: 'Sector 9 Government School, Jaipur',
    category: 'Service Delivery',
    sentiment: 'Positive',
    keywords: ['scholarship', 'payment', 'students'],
    priorityScore: 22,
    priorityLevel: 'Low',
    status: 'Resolved',
    department: 'General Civic Services',
    expectedSla: '7 days',
    adminReply: 'Your scholarship payment concern has been reviewed and the payment issue has been resolved.',
  },
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await AdminUser.updateOne(
      { email: ADMIN_EMAIL },
      {
        $set: {
          name: ADMIN_NAME,
          email: ADMIN_EMAIL,
          passwordHash,
          role: 'admin',
        },
      },
      { upsert: true }
    );

    await Promise.all(
      complaints.map((complaint, index) => {
        const trackingId = `GRV-${seedYear}-${String(index + 1).padStart(4, '0')}`;
        const { department, expectedSla, adminReply, ...seedComplaint } = complaint;
        return Complaint.updateOne(
          { trackingId },
          {
            $setOnInsert: {
              ...seedComplaint,
              trackingId,
              name: complaint.citizenName,
              address: complaint.location,
              priority: complaint.priorityLevel,
              dateFiled: new Date(),
            },
            $set: {
              department,
              expectedSla,
              status: complaint.status,
              ...(complaint.status === 'Resolved' && adminReply ? { adminReply } : {}),
            },
          },
          { upsert: true }
        );
      })
    );

    console.log('Seed complete: 1 demo admin and 8 civic complaints are available.');
    console.log(`Admin account provisioned for ${ADMIN_EMAIL}.`);
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error('Database seeding failed:', error);
  process.exitCode = 1;
});
