import mongoose from 'mongoose';

export interface IComplaint {
  _id: string;
  trackingId: string;
  name: string;
  email: string;
  phone?: string;
  department: string;
  category: string;
  description: string;
  address?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  complaintType?: string;
  status: 'Pending' | 'In Progress' | 'Resolved' | 'Escalated' | 'Closed';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  dateFiled: Date;
  reply?: string;
  adminReply?: string;
  updatedAt: Date;
  
  // NLP Analysis
  sentiment?: 'positive' | 'negative' | 'neutral';
  keywords?: string[];
  urgency?: number; // 1-10 scale
  complexity?: number; // 1-10 scale
  
  // Media
  image?: string;
  images?: string[];
  audio?: string;
  transcription?: string;
  documents?: string[];
  
  // Analytics
  viewCount?: number;
  responseTime?: number; // in hours
  satisfaction?: number; // 1-5 scale
  
  // Routing
  assignedTo?: string;
  estimatedResolution?: Date;
  tags?: string[];
  
  // Escalation
  escalationLevel?: number;
  escalationReason?: string;
  escalatedAt?: Date;
}

const complaintSchema = new mongoose.Schema<IComplaint>({
  trackingId: {
    type: String,
    required: true,
    unique: true,
  },
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
  },
  phone: {
    type: String,
  },
  department: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  address: {
    type: String,
  },
  location: {
    type: String,
  },
  latitude: {
    type: Number,
  },
  longitude: {
    type: Number,
  },
  complaintType: {
    type: String,
  },
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Resolved', 'Escalated', 'Closed'],
    default: 'Pending',
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Critical'],
    default: 'Medium',
  },
  dateFiled: {
    type: Date,
    default: Date.now,
  },
  reply: {
    type: String,
  },
  adminReply: {
    type: String,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  
  // NLP Analysis
  sentiment: {
    type: String,
    enum: ['positive', 'negative', 'neutral'],
  },
  keywords: [String],
  urgency: {
    type: Number,
    min: 1,
    max: 10,
  },
  complexity: {
    type: Number,
    min: 1,
    max: 10,
  },
  
  // Media
  image: String,
  images: [String],
  audio: String,
  transcription: String,
  documents: [String],
  
  // Analytics
  viewCount: {
    type: Number,
    default: 0,
  },
  responseTime: Number,
  satisfaction: {
    type: Number,
    min: 1,
    max: 5,
  },
  
  // Routing
  assignedTo: String,
  estimatedResolution: Date,
  tags: [String],
  
  // Escalation
  escalationLevel: {
    type: Number,
    default: 0,
  },
  escalationReason: String,
  escalatedAt: Date,
});

// Update the updatedAt field before saving
complaintSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

export default mongoose.models.Complaint || mongoose.model<IComplaint>('Complaint', complaintSchema);



