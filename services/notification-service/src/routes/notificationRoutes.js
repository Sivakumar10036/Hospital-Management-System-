const express = require('express');
const { body, validationResult } = require('express-validator');
const notificationController = require('../controllers/notificationController');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');

const router = express.Router();

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((err) => ({ field: err.path, message: err.msg })),
    });
  }
  return next();
};

router.use(authenticate);

router.get('/', notificationController.getMyNotifications);
router.put('/read-all', notificationController.markAllAsRead);
router.get('/preferences', notificationController.getPreferences);
router.put('/preferences', notificationController.updatePreferences);
router.get('/user/:userId', notificationController.getUserNotifications);
router.get('/:id', notificationController.getNotificationById);
router.put('/:id/read', notificationController.markAsRead);
router.delete('/:id', notificationController.deleteNotification);

router.post(
  '/reminders',
  authorizeRoles('Doctor', 'Admin', 'Superintendent'),
  [
    body('recipientUserId').trim().notEmpty().withMessage('recipientUserId is required'),
    body('recipientEmail').optional().isEmail().withMessage('recipientEmail must be valid'),
    body('appointmentId').trim().notEmpty().withMessage('appointmentId is required'),
    body('doctorId').trim().notEmpty().withMessage('doctorId is required'),
    body('appointmentDate').trim().notEmpty().withMessage('appointmentDate is required'),
    body('startTime').trim().notEmpty().withMessage('startTime is required'),
  ],
  validateRequest,
  notificationController.sendReminder
);

module.exports = router;
