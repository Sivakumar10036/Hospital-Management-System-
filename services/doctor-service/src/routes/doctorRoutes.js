const express = require('express');
const doctorController = require('../controllers/doctorController');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');
const {
  createDoctorValidation,
  updateDoctorValidation,
  scheduleValidation,
  doctorIdParamValidation,
} = require('../validators/doctorValidator');
const validateRequest = require('../middlewares/validateRequest');

const router = express.Router();

router.use(authenticate);

router.post(
  '/',
  authorizeRoles('Admin', 'Superintendent'),
  createDoctorValidation,
  validateRequest,
  doctorController.createDoctor
);

router.get(
  '/',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  doctorController.getAllDoctors
);

router.post(
  '/me',
  authorizeRoles('Doctor'),
  doctorController.initMyProfile
);

router.get(
  '/me',
  authorizeRoles('Doctor'),
  doctorController.getMyProfile
);

router.get(
  '/specialization/:specialization',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  doctorController.getDoctorsBySpecialization
);

router.get(
  '/:id',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  doctorIdParamValidation,
  validateRequest,
  doctorController.getDoctorById
);

router.put(
  '/:id',
  authorizeRoles('Doctor', 'Admin', 'Superintendent'),
  updateDoctorValidation,
  validateRequest,
  doctorController.updateDoctor
);

router.delete(
  '/:id',
  authorizeRoles('Admin'),
  doctorIdParamValidation,
  validateRequest,
  doctorController.deactivateDoctor
);

router.post(
  '/:id/schedule',
  authorizeRoles('Doctor', 'Admin', 'Superintendent'),
  scheduleValidation,
  validateRequest,
  doctorController.configureSchedule
);

router.get(
  '/:id/schedule',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  doctorIdParamValidation,
  validateRequest,
  doctorController.getDoctorSchedule
);

router.get(
  '/:id/appointments',
  authorizeRoles('Doctor', 'Admin', 'Superintendent'),
  doctorIdParamValidation,
  validateRequest,
  doctorController.getDoctorAppointments
);

module.exports = router;
