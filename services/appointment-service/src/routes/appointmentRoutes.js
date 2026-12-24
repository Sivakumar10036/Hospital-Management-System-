const express = require('express');
const appointmentController = require('../controllers/appointmentController');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');
const {
  bookAppointmentValidation,
  rescheduleAppointmentValidation,
  updateStatusValidation,
  cancelAppointmentValidation,
  availableSlotsValidation,
} = require('../validators/appointmentValidator');
const validateRequest = require('../middlewares/validateRequest');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  authorizeRoles('Admin', 'Superintendent'),
  appointmentController.getAllAppointments
);

router.post(
  '/',
  authorizeRoles('Patient', 'Admin', 'Superintendent'),
  bookAppointmentValidation,
  validateRequest,
  appointmentController.bookAppointment
);

router.get(
  '/available-slots/:doctorId',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  availableSlotsValidation,
  validateRequest,
  appointmentController.getAvailableSlots
);

router.get(
  '/patient/:patientId',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  appointmentController.getAppointmentsByPatient
);

router.get(
  '/doctor/:doctorId',
  authorizeRoles('Doctor', 'Admin', 'Superintendent'),
  appointmentController.getAppointmentsByDoctor
);

router.get(
  '/:id',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  appointmentController.getAppointmentById
);

router.put(
  '/:id/reschedule',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  rescheduleAppointmentValidation,
  validateRequest,
  appointmentController.rescheduleAppointment
);

router.put(
  '/:id/cancel',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  cancelAppointmentValidation,
  validateRequest,
  appointmentController.cancelAppointment
);

router.put(
  '/:id/accept',
  authorizeRoles('Doctor', 'Admin', 'Superintendent'),
  appointmentController.acceptAppointment
);

router.put(
  '/:id/reject',
  authorizeRoles('Doctor', 'Admin', 'Superintendent'),
  appointmentController.rejectAppointment
);

router.put(
  '/:id/suggest-slot',
  authorizeRoles('Doctor', 'Admin'),
  appointmentController.suggestAlternativeSlot
);

router.put(
  '/:id/status',
  authorizeRoles('Doctor', 'Admin', 'Superintendent'),
  updateStatusValidation,
  validateRequest,
  appointmentController.updateAppointmentStatus
);

module.exports = router;
