const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const config = require('../config/env');

const ROLES = ['Patient', 'Doctor', 'Admin', 'Superintendent'];
const APPROVAL_STATUSES = ['APPROVED', 'PENDING', 'REJECTED'];

const loginHistorySchema = new mongoose.Schema(
  {
    ipAddress: { type: String, default: 'unknown' },
    userAgent: { type: String, default: 'unknown' },
    loginAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['SUCCESS', 'FAILED'], default: 'SUCCESS' },
  },
  { _id: false }
);

const activeSessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true },
    ipAddress: { type: String, default: 'unknown' },
    userAgent: { type: String, default: 'unknown' },
    createdAt: { type: Date, default: Date.now },
    lastActiveAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    profilePicture: {
      type: String,
      default: '',
    },
    personalInfo: {
      dateOfBirth: { type: String, default: '' },
      gender: { type: String, default: '' },
      address: { type: String, default: '' },
      bio: { type: String, default: '' },
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters long'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ROLES,
        message: `Role must be one of: ${ROLES.join(', ')}`,
      },
      default: 'Patient',
    },
    approvalStatus: {
      type: String,
      enum: APPROVAL_STATUSES,
      default: 'APPROVED',
      index: true,
    },
    requestedDepartments: {
      type: [String],
      default: [],
    },
    approvedDepartments: {
      type: [String],
      default: [],
    },
    approvedBy: {
      type: String,
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    twoFactorEnabled: {
      type: Boolean,
      default: false,
    },
    twoFactorOtpHash: {
      type: String,
      select: false,
      default: null,
    },
    twoFactorOtpExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
    twoFactorOtpAttempts: {
      type: Number,
      select: false,
      default: 0,
    },
    preferences: {
      theme: { type: String, enum: ['light', 'dark'], default: 'light' },
      language: { type: String, default: 'en' },
      dateFormat: { type: String, default: 'YYYY-MM-DD' },
      timeZone: { type: String, default: 'Asia/Kolkata' },
    },
    privacy: {
      shareDataForResearch: { type: Boolean, default: false },
      marketingConsent: { type: Boolean, default: false },
      analyticsConsent: { type: Boolean, default: true },
    },
    loginHistory: {
      type: [loginHistorySchema],
      default: [],
    },
    activeSessions: {
      type: [activeSessionSchema],
      default: [],
    },
    lastLogin: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) {
    return next();
  }

  const salt = await bcrypt.genSalt(config.bcryptSaltRounds);
  this.password = await bcrypt.hash(this.password, salt);
  return next();
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = {
  User,
  ROLES,
  APPROVAL_STATUSES,
};
