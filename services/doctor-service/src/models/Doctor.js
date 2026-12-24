const mongoose = require('mongoose');
const crypto = require('crypto');

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const generateDoctorId = () => {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `DOC-${year}-${suffix}`;
};

const unavailableDateSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, 'Unavailable date is required'],
    },
    reason: {
      type: String,
      trim: true,
      default: 'Leave / Unavailable',
    },
  },
  { _id: true }
);

const doctorSchema = new mongoose.Schema(
  {
    doctorId: {
      type: String,
      unique: true,
      default: generateDoctorId,
      index: true,
    },
    userId: {
      type: String,
      required: [true, 'Auth Service userId is required'],
      unique: true,
      index: true,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [120, 'Full name cannot exceed 120 characters'],
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
      index: true,
    },
    department: {
      type: String,
      trim: true,
      default: function defaultDept() {
        return this.specialization;
      },
    },
    consultationType: {
      type: String,
      enum: ['In-person', 'Online', 'Both'],
      default: 'Both',
    },
    licenseNumber: {
      type: String,
      trim: true,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      default: '',
    },
    profilePicture: {
      type: String,
      default: '',
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 12,
      min: 0,
    },
    qualification: {
      type: String,
      required: [true, 'Qualification is required'],
      trim: true,
    },
    experience: {
      type: Number,
      required: [true, 'Years of experience is required'],
      min: [0, 'Experience cannot be negative'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required'],
      min: [0, 'Consultation fee cannot be negative'],
    },
    availableDays: {
      type: [String],
      enum: {
        values: DAYS_OF_WEEK,
        message: `Available days must be values from: ${DAYS_OF_WEEK.join(', ')}`,
      },
      default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    },
    workingHours: {
      start: {
        type: String,
        required: [true, 'Working start time is required'],
        match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Start time must be in HH:MM (24h) format'],
        default: '09:00',
      },
      end: {
        type: String,
        required: [true, 'Working end time is required'],
        match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'End time must be in HH:MM (24h) format'],
        default: '17:00',
      },
    },
    breakTime: {
      start: { type: String, default: '13:00' },
      end: { type: String, default: '14:00' },
    },
    blockedSlots: {
      type: [
        {
          date: { type: String, required: true },
          startTime: { type: String, required: true },
          endTime: { type: String, required: true },
          reason: { type: String, default: 'Blocked by doctor' },
        },
      ],
      default: [],
    },
    maxDailyAppointments: {
      type: Number,
      default: 20,
      min: 1,
      max: 100,
    },
    slotDurationMinutes: {
      type: Number,
      default: 30,
      min: [10, 'Slot duration must be at least 10 minutes'],
      max: [120, 'Slot duration cannot exceed 120 minutes'],
    },
    unavailableDates: {
      type: [unavailableDateSchema],
      default: [],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    deactivatedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Doctor = mongoose.model('Doctor', doctorSchema);

module.exports = {
  Doctor,
  DAYS_OF_WEEK,
};
