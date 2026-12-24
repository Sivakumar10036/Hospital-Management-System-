const mongoose = require('mongoose');
const crypto = require('crypto');

const generateRecordId = () => {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `REC-${year}-${suffix}`;
};

const prescriptionItemSchema = new mongoose.Schema(
  {
    medicineName: { type: String, required: true, trim: true },
    dosage: { type: String, required: true, trim: true },
    frequency: { type: String, required: true, trim: true },
    duration: { type: String, required: true, trim: true },
    instructions: { type: String, trim: true, default: '' },
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
    notes: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const medicalRecordSchema = new mongoose.Schema(
  {
    recordId: {
      type: String,
      unique: true,
      default: generateRecordId,
      index: true,
    },
    patientId: {
      type: String,
      required: [true, 'Patient ID is required'],
      trim: true,
      index: true,
    },
    patientUserId: {
      type: String,
      required: [true, 'Patient Auth userId is required'],
      index: true,
    },
    doctorId: {
      type: String,
      required: [true, 'Doctor ID is required'],
      trim: true,
      index: true,
    },
    doctorUserId: {
      type: String,
      required: [true, 'Doctor Auth userId is required'],
      index: true,
    },
    appointmentId: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    diagnosis: {
      type: String,
      required: [true, 'Diagnosis is required'],
      trim: true,
      maxlength: [1000, 'Diagnosis cannot exceed 1000 characters'],
    },
    symptoms: {
      type: [String],
      required: [true, 'Symptoms are required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one symptom must be provided',
      },
    },
    prescription: {
      type: [prescriptionItemSchema],
      default: [],
    },
    prescriptionStatus: {
      type: String,
      enum: ['DRAFT', 'ACTIVE', 'COMPLETED'],
      default: 'ACTIVE',
    },
    status: {
      type: String,
      enum: ['DRAFT', 'COMPLETED'],
      default: 'COMPLETED',
    },
    chiefComplaint: { type: String, trim: true, default: '' },
    clinicalObservations: { type: String, trim: true, default: '' },
    doctorsNotes: { type: String, trim: true, default: '' },
    followUpDate: { type: String, default: '' },
    vitals: {
      bloodPressure: { type: String, default: '' },
      heartRate: { type: String, default: '' },
      temperature: { type: String, default: '' },
      oxygenSaturation: { type: String, default: '' },
    },
    allergies: {
      type: [String],
      default: [],
    },
    chronicConditions: {
      type: [String],
      default: [],
    },
    treatmentDetails: {
      type: String,
      required: [true, 'Treatment details are required'],
      trim: true,
      maxlength: [2000, 'Treatment details cannot exceed 2000 characters'],
    },
    recordDate: {
      type: Date,
      default: Date.now,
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

const MedicalRecord = mongoose.model('MedicalRecord', medicalRecordSchema);

module.exports = MedicalRecord;
