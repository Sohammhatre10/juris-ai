import mongoose from 'mongoose';
import type { CaseStatus, LawyerProfile, Report } from '../../src/services/types.js';

export type UserRole = 'client' | 'lawyer';

export interface UserRecord {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  areas: string[];
  languages: string[];
  years: number;
  createdAt: Date;
}

const userSchema = new mongoose.Schema<UserRecord>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['client', 'lawyer'], required: true },
    areas: { type: [String], default: [] },
    languages: { type: [String], default: [] },
    years: { type: Number, default: 0, min: 0, max: 70 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

userSchema.index({ role: 1, name: 1 });

export const UserModel = mongoose.models.User || mongoose.model<UserRecord>('User', userSchema);

export interface StoredReport {
  _id: mongoose.Types.ObjectId;
  clientId: mongoose.Types.ObjectId;
  clientName: string;
  lawyerId: mongoose.Types.ObjectId | null;
  status: CaseStatus | 'draft';
  report: Report;
  createdAt: Date;
  message?: string;
}

const reportSchema = new mongoose.Schema<StoredReport>(
  {
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientName: { type: String, required: true },
    lawyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    status: {
      type: String,
      enum: ['draft', 'sent', 'reviewing', 'accepted', 'in_progress', 'resolved'],
      default: 'draft',
      index: true,
    },
    report: { type: mongoose.Schema.Types.Mixed, required: true },
    message: { type: String, maxlength: 1000 },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

export const ReportModel = mongoose.models.Report || mongoose.model<StoredReport>('Report', reportSchema);

export function toLawyerProfile(user: UserRecord): LawyerProfile {
  return {
    id: user._id.toString(),
    name: user.name,
    years: user.years,
    languages: user.languages,
    areas: user.areas,
    initials: user.name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? '')
      .join('')
      .toUpperCase(),
  };
}
