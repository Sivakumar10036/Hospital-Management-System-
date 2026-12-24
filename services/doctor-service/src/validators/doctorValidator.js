const { body, param } = require('express-validator');
const { DAYS_OF_WEEK } = require('../models/Doctor');

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const createDoctorValidation = [
  body('userId')
    .trim()
    .notEmpty()
    .withMessage('Auth Service userId is required'),

  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ min: 2, max: 120 })
    .withMessage('Full name must be between 2 and 120 characters'),

  body('specialization')
    .trim()
    .notEmpty()
    .withMessage('Specialization is required'),

  body('qualification')
    .trim()
    .notEmpty()
    .withMessage('Qualification is required'),

  body('experience')
    .notEmpty()
    .withMessage('Experience is required')
    .isFloat({ min: 0 })
    .withMessage('Experience must be a non-negative number'),

  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .matches(/^[+]?[\d\s\-()]{7,20}$/)
    .withMessage('Please provide a valid phone number'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('consultationFee')
    .notEmpty()
    .withMessage('Consultation fee is required')
    .isFloat({ min: 0 })
    .withMessage('Consultation fee must be a non-negative number'),

  body('availableDays')
    .optional()
    .isArray({ min: 1 })
    .withMessage('availableDays must be a non-empty array'),

  body('availableDays.*')
    .optional()
    .isIn(DAYS_OF_WEEK)
    .withMessage(`Each day must be one of: ${DAYS_OF_WEEK.join(', ')}`),

  body('workingHours.start')
    .optional()
    .matches(TIME_REGEX)
    .withMessage('workingHours.start must be in HH:MM (24h) format'),

  body('workingHours.end')
    .optional()
    .matches(TIME_REGEX)
    .withMessage('workingHours.end must be in HH:MM (24h) format'),
];

const updateDoctorValidation = [
  param('id').trim().notEmpty().withMessage('Doctor ID is required'),

  body('fullName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Full name must be between 2 and 120 characters'),

  body('specialization').optional().trim().notEmpty().withMessage('Specialization cannot be empty'),
  body('qualification').optional().trim().notEmpty().withMessage('Qualification cannot be empty'),
  body('experience')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Experience must be a non-negative number'),

  body('phone')
    .optional()
    .trim()
    .matches(/^[+]?[\d\s\-()]{7,20}$/)
    .withMessage('Please provide a valid phone number'),

  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('consultationFee')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Consultation fee must be a non-negative number'),

  body('isAvailable').optional().isBoolean().withMessage('isAvailable must be a boolean'),
];

const scheduleValidation = [
  param('id').trim().notEmpty().withMessage('Doctor ID is required'),

  body('availableDays')
    .optional()
    .isArray({ min: 1 })
    .withMessage('availableDays must be a non-empty array'),

  body('availableDays.*')
    .optional()
    .isIn(DAYS_OF_WEEK)
    .withMessage(`Each day must be one of: ${DAYS_OF_WEEK.join(', ')}`),

  body('workingHours').optional().isObject().withMessage('workingHours must be an object'),
  body('workingHours.start')
    .optional()
    .matches(TIME_REGEX)
    .withMessage('workingHours.start must be in HH:MM (24h) format'),
  body('workingHours.end')
    .optional()
    .matches(TIME_REGEX)
    .withMessage('workingHours.end must be in HH:MM (24h) format'),

  body('slotDurationMinutes')
    .optional()
    .isInt({ min: 10, max: 120 })
    .withMessage('slotDurationMinutes must be between 10 and 120'),

  body('isAvailable').optional().isBoolean().withMessage('isAvailable must be a boolean'),

  body('unavailableDates')
    .optional()
    .isArray()
    .withMessage('unavailableDates must be an array'),

  body('unavailableDates.*.date')
    .optional()
    .isISO8601()
    .withMessage('Each unavailable date must be a valid ISO 8601 date'),
];

const doctorIdParamValidation = [
  param('id').trim().notEmpty().withMessage('Doctor ID parameter is required'),
];

module.exports = {
  createDoctorValidation,
  updateDoctorValidation,
  scheduleValidation,
  doctorIdParamValidation,
};
