const express = require('express');
const patientController = require('../controllers/patientController');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');
const {
  createPatientValidation,
  updatePatientValidation,
  patientIdParamValidation,
} = require('../validators/patientValidator');
const validateRequest = require('../middlewares/validateRequest');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  authorizeRoles('Admin', 'Superintendent'),
  patientController.getAllPatients
);

router.post(
  '/',
  authorizeRoles('Patient', 'Admin', 'Superintendent'),
  createPatientValidation,
  validateRequest,
  patientController.createPatient
);

router.get(
  '/me',
  authorizeRoles('Patient'),
  patientController.getMyProfile
);

router.get(
  '/:id',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  patientIdParamValidation,
  validateRequest,
  patientController.getPatientById
);

router.put(
  '/:id',
  authorizeRoles('Patient', 'Admin', 'Superintendent'),
  updatePatientValidation,
  validateRequest,
  patientController.updatePatient
);

router.delete(
  '/:id',
  authorizeRoles('Admin', 'Superintendent'),
  patientIdParamValidation,
  validateRequest,
  patientController.deactivatePatient
);

router.get(
  '/:id/appointments',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  patientIdParamValidation,
  validateRequest,
  patientController.getPatientAppointments
);

module.exports = router;
