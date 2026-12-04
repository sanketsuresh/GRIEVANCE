import mongoose from 'mongoose';

export type ComplaintSentiment = 'Positive' | 'Neutral' | 'Negative' | 'Urgent';
export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type ComplaintStatus = 'Pending' | 'In Progress' | 'Resolved';

export interface IComplaint extends mongoose.Document {
  trackingId: string;
  citizenName: string;
  email: string;
  title: string;
  description: string;
  location: string;
  department: string;
  category: string;
  sentiment: ComplaintSentiment;
  keywords: string[];
  priorityScore: number;
  priorityLevel: ComplaintPriority;
  expectedSla: string;
  adminReply?: string;
  status: ComplaintStatus;
  createdAt: Date;
  updatedAt: Date;

  // Legacy fields are retained for existing pages and saved complaints.
  name?: string;
  phone?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  complaintType?: string;
  priority?: ComplaintPriority;
  dateFiled?: Date;
  reply?: string;
  urgency?: number;
  complexity?: number;
  image?: string;
  images?: string[];
  audio?: string;
  transcription?: string;
  documents?: string[];
  viewCount?: number;
  responseTime?: number;
  satisfaction?: number;
  assignedTo?: string;
  estimatedResolution?: Date;
  tags?: string[];
}

const complaintSchema = new mongoose.Schema<IComplaint>(
  {
    trackingId: {
      type: String,
      required: true,
      unique: true,
      match: /^GRV-\d{4}-\d{4}$/,
    },
    citizenName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    sentiment: {
      type: String,
      enum: ['Positive', 'Neutral', 'Negative', 'Urgent'],
      default: 'Neutral',
    },
    keywords: { type: [String], default: [] },
    priorityScore: { type: Number, min: 1, max: 100, default: 25 },
    priorityLevel: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    expectedSla: {
      type: String,
      enum: ['24 hours', '48 hours', '5 days', '7 days'],
      required: true,
      default: '5 days',
    },
    adminReply: { type: String, trim: true },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Resolved'],
      default: 'Pending',
    },

    name: { type: String, trim: true },
    phone: String,
    address: String,
    latitude: Number,
    longitude: Number,
    complaintType: String,
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'] },
    dateFiled: Date,
    reply: String,
    urgency: { type: Number, min: 1, max: 10 },
    complexity: { type: Number, min: 1, max: 10 },
    image: String,
    images: [String],
    audio: String,
    transcription: String,
    documents: [String],
    viewCount: { type: Number, default: 0 },
    responseTime: Number,
    satisfaction: { type: Number, min: 1, max: 5 },
    assignedTo: String,
    estimatedResolution: Date,
    tags: [String],
  },
  { timestamps: true }
);

complaintSchema.index({ status: 1, createdAt: -1 });
complaintSchema.index({ category: 1, createdAt: -1 });

export default (mongoose.models.Complaint as mongoose.Model<IComplaint>) ||
  mongoose.model<IComplaint>('Complaint', complaintSchema);
