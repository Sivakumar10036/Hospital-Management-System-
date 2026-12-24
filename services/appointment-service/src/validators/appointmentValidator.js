const { body, param, query } = require('express-validator');
const { APPOINTMENT_STATUSES } = require('../models/Appointment');

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const bookAppointmentValidation = [
  body('patientId')
    .trim()
    .notEmpty()
    .withMessage('patientId is required'),

  body('doctorId')
    .trim()
    .notEmpty()
    .withMessage('doctorId is required'),

  body('appointmentDate')
    .trim()
    .notEmpty()
    .withMessage('appointmentDate is required')
    .matches(DATE_REGEX)
    .withMessage('appointmentDate must be in YYYY-MM-DD format'),

  body('startTime')
    .trim()
    .notEmpty()
    .withMessage('startTime is required')
    .matches(TIME_REGEX)
    .withMessage('startTime must be in HH:MM (24h) format'),

  body('endTime')
    .trim()
    .notEmpty()
    .withMessage('endTime is required')
    .matches(TIME_REGEX)
    .withMessage('endTime must be in HH:MM (24h) format'),

  body('reason')
    .trim()
    .notEmpty()
    .withMessage('Reason for visit is required')
    .isLength({ max: 500 })
    .withMessage('Reason cannot exceed 500 characters'),

  body('consultationType')
    .optional()
    .isIn(['In-person', 'Online'])
    .withMessage('consultationType must be In-person or Online'),
];

const rescheduleAppointmentValidation = [
  param('id').trim().notEmpty().withMessage('Appointment ID is required'),
  body('appointmentDate')
    .trim()
    .notEmpty()
    .withMessage('appointmentDate is required')
    .matches(DATE_REGEX)
    .withMessage('appointmentDate must be in YYYY-MM-DD format'),
  body('startTime')
    .trim()
    .notEmpty()
    .withMessage('startTime is required')
    .matches(TIME_REGEX)
    .withMessage('startTime must be in HH:MM (24h) format'),
  body('endTime')
    .trim()
    .notEmpty()
    .withMessage('endTime is required')
    .matches(TIME_REGEX)
    .withMessage('endTime must be in HH:MM (24h) format'),
];

const updateStatusValidation = [
  param('id').trim().notEmpty().withMessage('Appointment ID is required'),
  body('status')
    .trim()
    .notEmpty()
    .withMessage('status is required')
    .isIn(APPOINTMENT_STATUSES)
    .withMessage(`status must be one of: ${APPOINTMENT_STATUSES.join(', ')}`),
];

const cancelAppointmentValidation = [
  param('id').trim().notEmpty().withMessage('Appointment ID is required'),
  body('cancellationReason')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Cancellation reason cannot exceed 300 characters'),
];

const availableSlotsValidation = [
  param('doctorId').trim().notEmpty().withMessage('doctorId is required'),
  query('date')
    .trim()
    .notEmpty()
    .withMessage('date query parameter is required (YYYY-MM-DD)')
    .matches(DATE_REGEX)
    .withMessage('date must be in YYYY-MM-DD format'),
];

module.exports = {
  bookAppointmentValidation,
  rescheduleAppointmentValidation,
  updateStatusValidation,
  cancelAppointmentValidation,
  availableSlotsValidation,
};
