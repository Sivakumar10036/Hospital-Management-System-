const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const adminController = require('../controllers/adminController');
const settingsController = require('../controllers/settingsController');
const { authenticate, optionalAuthenticate, authorizeRoles } = require('../middlewares/authMiddleware');
const {
  registerValidation,
  loginValidation,
  approvalValidation,
} = require('../validators/authValidator');
const {
  updateProfileValidation,
  changePasswordValidation,
  preferencesValidation,
  privacyValidation,
  supportValidation,
} = require('../validators/settingsValidator');
const validateRequest = require('../middlewares/validateRequest');

const router = express.Router();

router.post(
  '/register',
  optionalAuthenticate,
  registerValidation,
  validateRequest,
  authController.register
);
router.post('/login', loginValidation, validateRequest, authController.login);
router.post(
  '/verify-otp',
  [
    body('tempToken').notEmpty().withMessage('tempToken is required'),
    body('otp')
      .trim()
      .matches(/^\d{6}$/)
      .withMessage('OTP must be a 6-digit number'),
  ],
  validateRequest,
  authController.verifyOtp
);
router.post(
  '/resend-otp',
  [body('tempToken').notEmpty().withMessage('tempToken is required')],
  validateRequest,
  authController.resendOtp
);
router.get('/profile', authenticate, authController.getProfile);
router.put(
  '/profile',
  authenticate,
  updateProfileValidation,
  validateRequest,
  settingsController.updateProfile
);
router.put(
  '/change-password',
  authenticate,
  changePasswordValidation,
  validateRequest,
  settingsController.changePassword
);
router.post('/logout', authenticate, authController.logout);
router.post('/logout-all', authenticate, settingsController.logoutAllDevices);

// Settings & Privacy routes
router.get('/settings', authenticate, settingsController.getSettings);
router.put(
  '/settings/preferences',
  authenticate,
  preferencesValidation,
  validateRequest,
  settingsController.updatePreferences
);
router.put(
  '/settings/privacy',
  authenticate,
  privacyValidation,
  validateRequest,
  settingsController.updatePrivacy
);
router.put('/settings/security/2fa', authenticate, settingsController.toggleTwoFactor);
router.delete('/settings/sessions/:sessionId', authenticate, settingsController.revokeSession);
router.post(
  '/settings/deactivate',
  authenticate,
  [body('password').notEmpty().withMessage('Password confirmation is required')],
  validateRequest,
  settingsController.deactivateAccount
);
router.delete(
  '/settings/account',
  authenticate,
  [body('password').notEmpty().withMessage('Password confirmation is required')],
  validateRequest,
  settingsController.deleteAccount
);
router.get('/settings/export-data', authenticate, settingsController.exportUserData);
router.post(
  '/settings/support',
  authenticate,
  supportValidation,
  validateRequest,
  settingsController.submitSupportTicket
);

// Role-restricted System Administration Settings
router.get(
  '/settings/system',
  authenticate,
  authorizeRoles('Admin', 'Superintendent'),
  settingsController.getSystemSettings
);
router.put(
  '/settings/system',
  authenticate,
  authorizeRoles('Admin'),
  settingsController.updateSystemSettings
);

// Admin & Superintendent approval routes
router.get(
  '/admin/pending-users',
  authenticate,
  authorizeRoles('Admin', 'Superintendent'),
  authController.getPendingUsers
);
router.get('/admin/users', authenticate, authorizeRoles('Admin', 'Superintendent'), authController.getAllUsers);
router.put(
  '/admin/users/:id/approval',
  authenticate,
  authorizeRoles('Admin', 'Superintendent'),
  approvalValidation,
  validateRequest,
  authController.reviewApproval
);

// Admin-only User Management, RBAC & Audit Logs
router.put(
  '/admin/users/:id',
  authenticate,
  authorizeRoles('Admin'),
  adminController.updateUserByAdmin
);
router.post(
  '/admin/users/:id/reset-password',
  authenticate,
  authorizeRoles('Admin'),
  adminController.resetUserPasswordByAdmin
);
router.get(
  '/admin/roles',
  authenticate,
  authorizeRoles('Admin'),
  adminController.getRolePermissions
);
router.put(
  '/admin/roles/:roleName',
  authenticate,
  authorizeRoles('Admin'),
  adminController.updateRolePermissions
);
router.get(
  '/admin/audit-logs',
  authenticate,
  authorizeRoles('Admin'),
  adminController.getAdminAuditLogs
);

module.exports = router;
