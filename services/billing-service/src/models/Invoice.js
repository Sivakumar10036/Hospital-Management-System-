const mongoose = require('mongoose');
const crypto = require('crypto');

const INVOICE_STATUSES = ['PENDING', 'PAID', 'CANCELLED', 'REFUNDED'];

const generateInvoiceId = () => {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `INV-${year}-${suffix}`;
};

const invoiceSchema = new mongoose.Schema(
  {
    invoiceId: {
      type: String,
      unique: true,
      default: generateInvoiceId,
      index: true,
    },
    appointmentId: {
      type: String,
      required: true,
      unique: true,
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
    doctorId: {
      type: String,
      required: true,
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
    status: {
      type: String,
      enum: INVOICE_STATUSES,
      default: 'PENDING',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ['CARD', 'UPI', 'CASH', 'NETBANKING', null],
      default: null,
    },
    transactionId: {
      type: String,
      default: null,
    },
    paidAt: {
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

const Invoice = mongoose.model('Invoice', invoiceSchema);

module.exports = {
  Invoice,
  INVOICE_STATUSES,
};
