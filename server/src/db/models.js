import mongoose from 'mongoose';
import {
  ALL_ROLES,
  APPROVAL_STATUS,
  COMPLAINT_STATUS_LIST,
  DEPARTMENT_LIST,
  PRIORITY_LEVELS,
  ACTION_APPROVAL_STATUS,
} from '../config/constants.js';

const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    mobile: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ALL_ROLES, required: true, index: true },
    department: { type: String, enum: [...DEPARTMENT_LIST, null], default: null },
    employeeId: { type: String, default: null },
    designation: { type: String, default: null },
    city: { type: String, default: '' },
    address: { type: String, default: '' },
    approvalStatus: {
      type: String,
      enum: Object.values(APPROVAL_STATUS),
      default: APPROVAL_STATUS.PENDING,
      index: true,
    },
    isActive: { type: Boolean, default: true },
    verificationNote: { type: String, default: '' },
    createdBy: { type: String, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const complaintTimelineSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    message: { type: String, required: true },
    actorName: { type: String, required: true },
    actorRole: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ticketCode: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, required: true },
    department: { type: String, enum: DEPARTMENT_LIST, required: true, index: true },
    location: { type: String, required: true },
    ward: { type: String, default: 'Ward 1' },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    imageUrl: { type: String, default: null },
    status: { type: String, enum: COMPLAINT_STATUS_LIST, default: 'AI_CLASSIFIED', index: true },
    priority: { type: String, enum: Object.values(PRIORITY_LEVELS), default: 'MEDIUM', index: true },
    severityScore: { type: Number, default: 50 },
    estimatedSlaHours: { type: Number, default: 48 },
    citizenId: { type: String, required: true, index: true },
    citizenName: { type: String, required: true },
    citizenEmail: { type: String, required: true },
    assignedToId: { type: String, default: null },
    assignedToName: { type: String, default: null },
    assignedDepartment: { type: String, enum: DEPARTMENT_LIST, required: true },
    aiAnalysis: {
      summary: { type: String, default: '' },
      rootCause: { type: String, default: '' },
      recommendations: [{ type: String }],
      confidence: { type: Number, default: 0.85 },
      detectedKeywords: [{ type: String }],
      suggestedDepartment: { type: String, default: '' },
      suggestedPriority: { type: String, default: 'MEDIUM' },
      estimatedBudget: { type: String, default: '' },
      publicSafetyImpact: { type: String, default: 'Moderate' },
    },
    resolutionNotes: { type: String, default: '' },
    metrics: { type: mongoose.Schema.Types.Mixed, default: {} },
    timeline: [complaintTimelineSchema],
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const notificationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, enum: ['INFO', 'SUCCESS', 'WARNING', 'ALERT'], default: 'INFO' },
    complaintId: { type: String, default: null },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

const approvalActionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    actionType: { type: String, required: true },
    department: { type: String, enum: DEPARTMENT_LIST, required: true },
    estimatedCost: { type: String, default: 'TBD' },
    priority: { type: String, enum: Object.values(PRIORITY_LEVELS), default: 'HIGH' },
    complaintId: { type: String, default: null },
    requestedById: { type: String, required: true },
    requestedByName: { type: String, required: true },
    requestedByRole: { type: String, required: true },
    status: {
      type: String,
      enum: Object.values(ACTION_APPROVAL_STATUS),
      default: ACTION_APPROVAL_STATUS.PENDING,
      index: true,
    },
    decisionNote: { type: String, default: '' },
    decidedByName: { type: String, default: null },
    decidedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const passwordResetSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    email: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
    used: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
export const ComplaintModel = mongoose.models.Complaint || mongoose.model('Complaint', complaintSchema);
export const NotificationModel =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
export const ApprovalActionModel =
  mongoose.models.ApprovalAction || mongoose.model('ApprovalAction', approvalActionSchema);
export const PasswordResetModel =
  mongoose.models.PasswordReset || mongoose.model('PasswordReset', passwordResetSchema);
