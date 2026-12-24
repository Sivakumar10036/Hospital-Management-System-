const { body, param } = require('express-validator');
const { GENDERS, BLOOD_GROUPS } = require('../models/Patient');

const createPatientValidation = [
  body('userId')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('userId must be a non-empty string'),

  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ min: 2, max: 120 })
    .withMessage('Full name must be between 2 and 120 characters'),

  body('dateOfBirth')
    .notEmpty()
    .withMessage('Date of birth is required')
    .isISO8601()
    .withMessage('Date of birth must be a valid ISO 8601 date (YYYY-MM-DD)')
    .custom((value) => {
      if (new Date(value) >= new Date()) {
        throw new Error('Date of birth must be in the past');
      }
      return true;
    }),

  body('gender')
    .notEmpty()
    .withMessage('Gender is required')
    .isIn(GENDERS)
    .withMessage(`Gender must be one of: ${GENDERS.join(', ')}`),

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

  body('address').isObject().withMessage('Address must be an object'),
  body('address.street').trim().notEmpty().withMessage('Street address is required'),
  body('address.city').trim().notEmpty().withMessage('City is required'),
  body('address.state').trim().notEmpty().withMessage('State is required'),
  body('address.postalCode').trim().notEmpty().withMessage('Postal code is required'),
  body('address.country').optional().trim().notEmpty().withMessage('Country cannot be empty'),

  body('bloodGroup')
    .notEmpty()
    .withMessage('Blood group is required')
    .isIn(BLOOD_GROUPS)
    .withMessage(`Blood group must be one of: ${BLOOD_GROUPS.join(', ')}`),

  body('emergencyContact').isObject().withMessage('Emergency contact must be an object'),
  body('emergencyContact.name').trim().notEmpty().withMessage('Emergency contact name is required'),
  body('emergencyContact.relationship')
    .trim()
    .notEmpty()
    .withMessage('Emergency contact relationship is required'),
  body('emergencyContact.phone')
    .trim()
    .notEmpty()
    .withMessage('Emergency contact phone is required')
    .matches(/^[+]?[\d\s\-()]{7,20}$/)
    .withMessage('Please provide a valid emergency contact phone number'),
];

const updatePatientValidation = [
  param('id').trim().notEmpty().withMessage('Patient ID is required'),

  body('fullName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Full name must be between 2 and 120 characters'),

  body('dateOfBirth')
    .optional()
    .isISO8601()
    .withMessage('Date of birth must be a valid ISO 8601 date')
    .custom((value) => {
      if (new Date(value) >= new Date()) {
        throw new Error('Date of birth must be in the past');
      }
      return true;
    }),

  body('gender')
    .optional()
    .isIn(GENDERS)
    .withMessage(`Gender must be one of: ${GENDERS.join(', ')}`),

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

  body('bloodGroup')
    .optional()
    .isIn(BLOOD_GROUPS)
    .withMessage(`Blood group must be one of: ${BLOOD_GROUPS.join(', ')}`),

  body('address').optional().isObject().withMessage('Address must be an object'),
  body('emergencyContact').optional().isObject().withMessage('Emergency contact must be an object'),
  body('emergencyContact.phone')
    .optional()
    .trim()
    .matches(/^[+]?[\d\s\-()]{7,20}$/)
    .withMessage('Please provide a valid emergency contact phone number'),
];

const patientIdParamValidation = [
  param('id').trim().notEmpty().withMessage('Patient ID parameter is required'),
];

module.exports = {
  createPatientValidation,
  updatePatientValidation,
  patientIdParamValidation,
};
