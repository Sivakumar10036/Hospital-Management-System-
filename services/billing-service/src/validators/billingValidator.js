const { body } = require('express-validator');
const { PAYMENT_METHODS } = require('../models/Bill');

const FORBIDDEN_SENSITIVE_FIELDS = [
  'cardNumber',
  'card_number',
  'cvv',
  'cvc',
  'cardCvv',
  'pin',
  'expiryDate',
  'cardExpiry',
];

const createBillValidation = [
  body('patientId').trim().notEmpty().withMessage('patientId is required'),
  body('patientUserId').optional().trim().notEmpty().withMessage('patientUserId cannot be empty'),
  body('appointmentId').trim().notEmpty().withMessage('appointmentId is required'),
  body('doctorId').trim().notEmpty().withMessage('doctorId is required'),
  body('consultationFee')
    .notEmpty()
    .withMessage('consultationFee is required')
    .isFloat({ min: 0 })
    .withMessage('consultationFee must be a non-negative number'),
  body('additionalCharges')
    .optional()
    .isArray()
    .withMessage('additionalCharges must be an array of { description, amount }'),
  body('additionalCharges.*.description')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Each additional charge requires a description'),
  body('additionalCharges.*.amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Each additional charge amount must be non-negative'),
];

const createPaymentValidation = [
  body('billId').trim().notEmpty().withMessage('billId is required'),
  body('paymentMethod')
    .trim()
    .notEmpty()
    .withMessage('paymentMethod is required')
    .isIn(PAYMENT_METHODS)
    .withMessage(`paymentMethod must be one of: ${PAYMENT_METHODS.join(', ')}`),
  body('paymentToken')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('paymentToken must be a non-empty string'),
  body().custom((value, { req }) => {
    for (const field of FORBIDDEN_SENSITIVE_FIELDS) {
      if (req.body[field] !== undefined) {
        throw new Error(`Sensitive credential '${field}' must never be sent or stored`);
      }
    }
    const key = req.headers['idempotency-key'] || value.idempotencyKey;
    if (!key || typeof key !== 'string' || !key.trim()) {
      throw new Error('Idempotency-Key header or idempotencyKey field is required');
    }
    return true;
  }),
];

module.exports = {
  createBillValidation,
  createPaymentValidation,
};
