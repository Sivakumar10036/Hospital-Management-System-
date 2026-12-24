const billingService = require('../services/billingService');

const createBill = async (req, res, next) => {
  try {
    const bill = await billingService.createBill(req.body, req.user);
    res.status(201).json({
      success: true,
      message: 'Bill generated successfully',
      data: { bill },
    });
  } catch (error) {
    next(error);
  }
};

const getBillById = async (req, res, next) => {
  try {
    const bill = await billingService.getBillById(req.params.id, req.user);
    res.status(200).json({
      success: true,
      data: { bill },
    });
  } catch (error) {
    next(error);
  }
};

const getBillsByPatient = async (req, res, next) => {
  try {
    const bills = await billingService.getBillsByPatient(
      req.params.patientId,
      req.user,
      req.query
    );
    res.status(200).json({
      success: true,
      count: bills.length,
      data: { bills },
    });
  } catch (error) {
    next(error);
  }
};

const createPayment = async (req, res, next) => {
  try {
    const idempotencyKey = (req.headers['idempotency-key'] || req.body.idempotencyKey).trim();
    const { payment, idempotentReplay } = await billingService.processPayment(
      req.body,
      idempotencyKey,
      req.user
    );

    const statusCode = idempotentReplay ? 200 : payment.paymentStatus === 'SUCCESS' ? 201 : 402;
    res.status(statusCode).json({
      success: payment.paymentStatus === 'SUCCESS',
      message: idempotentReplay
        ? 'Idempotent replay: returning existing payment record'
        : payment.paymentStatus === 'SUCCESS'
          ? 'Payment processed successfully'
          : 'Payment failed',
      data: { payment },
    });
  } catch (error) {
    next(error);
  }
};

const getPaymentById = async (req, res, next) => {
  try {
    const payment = await billingService.getPaymentById(req.params.id, req.user);
    res.status(200).json({
      success: true,
      data: { payment },
    });
  } catch (error) {
    next(error);
  }
};

const getPaymentsByPatient = async (req, res, next) => {
  try {
    const payments = await billingService.getPaymentsByPatient(req.params.patientId, req.user);
    res.status(200).json({ success: true, count: payments.length, data: { payments } });
  } catch (error) {
    next(error);
  }
};

const getBillsByDoctor = async (req, res, next) => {
  try {
    const bills = await billingService.getBillsByDoctor(req.params.doctorId);
    res.status(200).json({ success: true, count: bills.length, data: { bills } });
  } catch (error) {
    next(error);
  }
};

const getAllBills = async (_req, res, next) => {
  try {
    const bills = await billingService.getAllBills();
    res.status(200).json({ success: true, count: bills.length, data: { bills } });
  } catch (error) {
    next(error);
  }
};

const getAllPayments = async (_req, res, next) => {
  try {
    const payments = await billingService.getAllPayments();
    res.status(200).json({ success: true, count: payments.length, data: { payments } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createBill,
  getAllBills,
  getBillById,
  getBillsByPatient,
  getBillsByDoctor,
  createPayment,
  getAllPayments,
  getPaymentById,
  getPaymentsByPatient,
};
