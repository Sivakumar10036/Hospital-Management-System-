const { body } = require('express-validator');

const updateProfileValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[+]?[\d\s\-()]{7,20}$/)
    .withMessage('Please provide a valid phone number'),
  body('profilePicture')
    .optional({ values: 'falsy' })
    .isString()
    .isLength({ max: 1500000 })
    .withMessage('Profile picture payload is too large (max ~1MB)'),
  body('personalInfo').optional().isObject().withMessage('personalInfo must be an object'),
];

const changePasswordValidation = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain uppercase, lowercase, and a number'),
  body('confirmPassword')
    .notEmpty()
    .withMessage('Please confirm your new password')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('New password and confirmation do not match');
      }
      return true;
    }),
];

const preferencesValidation = [
  body('theme').optional().isIn(['light', 'dark']).withMessage('theme must be light or dark'),
  body('language').optional().isIn(['en', 'hi', 'ta', 'es']).withMessage('Unsupported language'),
  body('dateFormat')
    .optional()
    .isIn(['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY'])
    .withMessage('Unsupported date format'),
  body('timeZone').optional().trim().notEmpty().withMessage('timeZone cannot be empty'),
];

const privacyValidation = [
  body('shareDataForResearch').optional().isBoolean(),
  body('marketingConsent').optional().isBoolean(),
  body('analyticsConsent').optional().isBoolean(),
];

const supportValidation = [
  body('category')
    .optional()
    .isIn(['SUPPORT', 'BUG_REPORT', 'ACCOUNT', 'BILLING'])
    .withMessage('Invalid support category'),
  body('subject').trim().notEmpty().withMessage('Subject is required').isLength({ max: 150 }),
  body('description').trim().notEmpty().withMessage('Description is required').isLength({ max: 2000 }),
];

module.exports = {
  updateProfileValidation,
  changePasswordValidation,
  preferencesValidation,
  privacyValidation,
  supportValidation,
};
