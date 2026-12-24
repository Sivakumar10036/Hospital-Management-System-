const crypto = require('crypto');
const mongoose = require('mongoose');
const { Bill } = require('../models/Bill');
const Payment = require('../models/Payment');
const paymentProvider = require('../providers/paymentProvider');
const { AppError } = require('../middlewares/errorHandler');
const { publishPaymentCompleted } = require('../events/billingPublisher');

const calculateTotal = (consultationFee, additionalCharges = []) => {
  const additionalTotal = additionalCharges.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  return {
    additionalChargesTotal: additionalTotal,
    totalAmount: Number(consultationFee) + additionalTotal,
  };
};

const findBillByIdentifier = async (id) => {
  const query = mongoose.Types.ObjectId.isValid(id)
    ? { $or: [{ _id: id }, { billId: id }, { appointmentId: id }] }
    : { $or: [{ billId: id }, { appointmentId: id }] };

  const bill = await Bill.findOne(query);
  if (!bill) {
    throw new AppError('Bill not found', 404);
  }
  return bill;
};

const findPaymentByIdentifier = async (id) => {
  const query = mongoose.Types.ObjectId.isValid(id)
    ? { $or: [{ _id: id }, { paymentId: id }, { transactionId: id }] }
    : { $or: [{ paymentId: id }, { transactionId: id }] };

  const payment = await Payment.findOne(query);
  if (!payment) {
    throw new AppError('Payment not found', 404);
  }
  return payment;
};

/**
 * Creates a bill for an appointment, preventing duplicate bills for the same appointmentId.
 */
const createBill = async (payload, currentUser) => {
  const existing = await Bill.findOne({ appointmentId: payload.appointmentId }).lean();
  if (existing) {
    throw new AppError('A bill already exists for this appointment', 409);
  }

  const additionalCharges = payload.additionalCharges || [];
  const { totalAmount } = calculateTotal(payload.consultationFee, additionalCharges);

  const bill = await Bill.create({
    patientId: payload.patientId,
    patientUserId: payload.patientUserId || currentUser.userId,
    appointmentId: payload.appointmentId,
    doctorId: payload.doctorId,
    consultationFee: payload.consultationFee,
    additionalCharges,
    totalAmount,
    currency: payload.currency || 'INR',
    paymentStatus: 'PENDING',
  });

  return bill;
};

const getBillById = async (id, currentUser) => {
  const bill = await findBillByIdentifier(id);
  if (currentUser.role === 'Patient' && bill.patientUserId !== currentUser.userId) {
    throw new AppError('You are not authorized to view this bill', 403);
  }
  return bill;
};

const getBillsByPatient = async (patientId, currentUser, query = {}) => {
  const filter = { patientId };
  if (query.paymentStatus) {
    filter.paymentStatus = query.paymentStatus;
  }

  const bills = await Bill.find(filter).sort({ createdAt: -1 });
  if (currentUser.role === 'Patient') {
    const unauthorized = bills.some((b) => b.patientUserId !== currentUser.userId);
    if (unauthorized) {
      throw new AppError('You are not authorized to view these bills', 403);
    }
  }
  return bills;
};

/**
 * Idempotently processes a payment for a bill using the SecurePaymentProvider.
 */
const processPayment = async (payload, idempotencyKey, currentUser) => {
  const existingPayment = await Payment.findOne({ idempotencyKey });
  if (existingPayment) {
    if (
      currentUser.role === 'Patient' &&
      existingPayment.patientUserId !== currentUser.userId
    ) {
      throw new AppError('You are not authorized to access this payment', 403);
    }
    return { payment: existingPayment, idempotentReplay: true };
  }

  const bill = await findBillByIdentifier(payload.billId);
  if (currentUser.role === 'Patient' && bill.patientUserId !== currentUser.userId) {
    throw new AppError('You are not authorized to pay this bill', 403);
  }

  if (bill.paymentStatus === 'SUCCESS') {
    throw new AppError('This bill has already been paid', 400);
  }
  if (bill.paymentStatus === 'REFUNDED') {
    throw new AppError('Cannot pay a refunded bill', 400);
  }

  const providerResult = await paymentProvider.processPayment({
    amount: bill.totalAmount,
    currency: bill.currency,
    paymentMethod: payload.paymentMethod,
    billId: bill.billId,
    idempotencyKey,
    simulateFailure: Boolean(payload.simulateFailure),
  });

  const additionalChargesTotal = (bill.additionalCharges || []).reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  const payment = await Payment.create({
    billId: bill.billId,
    patientId: bill.patientId,
    patientUserId: bill.patientUserId,
    amount: bill.totalAmount,
    currency: bill.currency,
    paymentMethod: payload.paymentMethod,
    paymentStatus: providerResult.status,
    transactionId: providerResult.transactionId,
    idempotencyKey,
    receipt: {
      receiptNumber: `RCPT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      issuedAt: providerResult.processedAt,
      appointmentId: bill.appointmentId,
      consultationFee: bill.consultationFee,
      additionalChargesTotal,
      totalAmount: bill.totalAmount,
    },
  });

  bill.paymentStatus = providerResult.status;
  bill.paymentMethod = payload.paymentMethod;
  bill.transactionId = providerResult.transactionId;
  await bill.save();

  if (providerResult.status === 'SUCCESS') {
    publishPaymentCompleted(bill, payment);
  }

  return { payment, idempotentReplay: false };
};

const getPaymentById = async (id, currentUser) => {
  const payment = await findPaymentByIdentifier(id);
  if (currentUser.role === 'Patient' && payment.patientUserId !== currentUser.userId) {
    throw new AppError('You are not authorized to view this payment', 403);
  }
  return payment;
};

const getPaymentsByPatient = async (patientId, currentUser) => {
  const payments = await Payment.find({ patientId }).sort({ createdAt: -1 });
  if (currentUser.role === 'Patient') {
    const unauthorized = payments.some((p) => p.patientUserId !== currentUser.userId);
    if (unauthorized) {
      throw new AppError('You are not authorized to view these payments', 403);
    }
  }
  return payments;
};

const getBillsByDoctor = async (doctorId) => {
  return Bill.find({ doctorId }).sort({ createdAt: -1 });
};

const getAllBills = async () => {
  return Bill.find({}).sort({ createdAt: -1 }).lean();
};

const getAllPayments = async () => {
  return Payment.find({}).sort({ createdAt: -1 }).lean();
};

module.exports = {
  calculateTotal,
  createBill,
  getAllBills,
  getBillById,
  getBillsByPatient,
  getBillsByDoctor,
  processPayment,
  getAllPayments,
  getPaymentById,
  getPaymentsByPatient,
};
