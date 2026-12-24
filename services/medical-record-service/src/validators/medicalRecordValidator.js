const { body, param } = require('express-validator');

const createMedicalRecordValidation = [
  body('patientId').trim().notEmpty().withMessage('patientId is required'),
  body('doctorId').trim().notEmpty().withMessage('doctorId is required'),
  body('appointmentId').optional().trim().notEmpty().withMessage('appointmentId cannot be empty'),

  body('diagnosis')
    .trim()
    .notEmpty()
    .withMessage('Diagnosis is required')
    .isLength({ max: 1000 })
    .withMessage('Diagnosis cannot exceed 1000 characters'),

  body('symptoms')
    .isArray({ min: 1 })
    .withMessage('Symptoms must be a non-empty array of strings'),
  body('symptoms.*').isString().trim().notEmpty().withMessage('Each symptom must be a non-empty string'),

  body('prescription').optional().isArray().withMessage('Prescription must be an array'),
  body('prescription.*.medicineName')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('medicineName is required for each prescription item'),
  body('prescription.*.dosage')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('dosage is required for each prescription item'),
  body('prescription.*.frequency')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('frequency is required for each prescription item'),
  body('prescription.*.duration')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('duration is required for each prescription item'),

  body('treatmentDetails')
    .trim()
    .notEmpty()
    .withMessage('Treatment details are required')
    .isLength({ max: 2000 })
    .withMessage('Treatment details cannot exceed 2000 characters'),

  body('recordDate').optional().isISO8601().withMessage('recordDate must be a valid ISO 8601 date'),
];

const updateMedicalRecordValidation = [
  param('id').trim().notEmpty().withMessage('Record ID is required'),

  body('diagnosis')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Diagnosis cannot be empty')
    .isLength({ max: 1000 })
    .withMessage('Diagnosis cannot exceed 1000 characters'),

  body('symptoms')
    .optional()
    .isArray({ min: 1 })
    .withMessage('Symptoms must be a non-empty array of strings'),

  body('prescription').optional().isArray().withMessage('Prescription must be an array'),
  body('prescription.*.medicineName')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('medicineName is required for each prescription item'),
  body('prescription.*.dosage')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('dosage is required for each prescription item'),
  body('prescription.*.frequency')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('frequency is required for each prescription item'),
  body('prescription.*.duration')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('duration is required for each prescription item'),

  body('treatmentDetails')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Treatment details cannot be empty')
    .isLength({ max: 2000 })
    .withMessage('Treatment details cannot exceed 2000 characters'),
];

module.exports = {
  createMedicalRecordValidation,
  updateMedicalRecordValidation,
};
