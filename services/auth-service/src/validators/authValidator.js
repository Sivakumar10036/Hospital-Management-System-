const { body, param } = require('express-validator');
const { ROLES } = require('../models/User');

const registerValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),

  body('role')
    .optional()
    .isIn(ROLES)
    .withMessage(`Role must be one of: ${ROLES.join(', ')}`),

  body('requestedDepartments')
    .optional()
    .isArray()
    .withMessage('requestedDepartments must be an array of department names'),
];

const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];

const approvalValidation = [
  param('id').trim().notEmpty().withMessage('User ID is required'),
  body('action')
    .trim()
    .notEmpty()
    .withMessage('action is required')
    .isIn(['APPROVE', 'REJECT'])
    .withMessage('action must be APPROVE or REJECT'),
  body('approvedDepartments')
    .optional()
    .isArray()
    .withMessage('approvedDepartments must be an array'),
  body('rejectionReason').optional().trim().isString(),
];

module.exports = {
  registerValidation,
  loginValidation,
  approvalValidation,
};
