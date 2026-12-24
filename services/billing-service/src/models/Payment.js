const mongoose = require('mongoose');
const crypto = require('crypto');
const { PAYMENT_STATUSES, PAYMENT_METHODS } = require('./Bill');

const generatePaymentId = () => {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PAY-${year}-${suffix}`;
};

const paymentSchema = new mongoose.Schema(
  {
    paymentId: {
      type: String,
      unique: true,
      default: generatePaymentId,
      index: true,
    },
    billId: {
      type: String,
      required: true,
      index: true,
    },
    patientId: {
      type: String,
      required: true,
      index: true,
    },
    patientUserId: {
      type: String,
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      required: true,
    },
    transactionId: {
      type: String,
      required: true,
      unique: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    receipt: {
      receiptNumber: { type: String, required: true },
      issuedAt: { type: Date, required: true },
      appointmentId: { type: String, required: true },
      consultationFee: { type: Number, required: true },
      additionalChargesTotal: { type: Number, required: true },
      totalAmount: { type: Number, required: true },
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

const Payment = mongoose.model('Payment', paymentSchema);

module.exports = Payment;
