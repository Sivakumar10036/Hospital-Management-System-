const mongoose = require('mongoose');
const crypto = require('crypto');

const PAYMENT_STATUSES = ['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED'];
const PAYMENT_METHODS = ['CARD', 'UPI', 'CASH', 'NETBANKING'];

const generateBillId = () => {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `BILL-${year}-${suffix}`;
};

const additionalChargeSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const billSchema = new mongoose.Schema(
  {
    billId: {
      type: String,
      unique: true,
      default: generateBillId,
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
    appointmentId: {
      type: String,
      required: [true, 'Appointment ID is required'],
      unique: true,
      trim: true,
      index: true,
    },
    doctorId: {
      type: String,
      required: [true, 'Doctor ID is required'],
      trim: true,
    },
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required'],
      min: [0, 'Consultation fee cannot be negative'],
    },
    additionalCharges: {
      type: [additionalChargeSchema],
      default: [],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, 'Total amount cannot be negative'],
    },
    currency: {
      type: String,
      default: 'INR',
    },
    paymentStatus: {
      type: String,
      enum: {
        values: PAYMENT_STATUSES,
        message: `Payment status must be one of: ${PAYMENT_STATUSES.join(', ')}`,
      },
      default: 'PENDING',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: [...PAYMENT_METHODS, null],
      default: null,
    },
    transactionId: {
      type: String,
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

const Bill = mongoose.model('Bill', billSchema);

module.exports = {
  Bill,
  PAYMENT_STATUSES,
  PAYMENT_METHODS,
};
