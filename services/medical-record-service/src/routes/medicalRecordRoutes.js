const express = require('express');
const medicalRecordController = require('../controllers/medicalRecordController');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');
const {
  createMedicalRecordValidation,
  updateMedicalRecordValidation,
} = require('../validators/medicalRecordValidator');
const validateRequest = require('../middlewares/validateRequest');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  authorizeRoles('Admin', 'Superintendent'),
  medicalRecordController.getAllMedicalRecordsOverview
);

router.get(
  '/lab-reports',
  authorizeRoles('Admin', 'Superintendent'),
  medicalRecordController.getAllLabReports
);

router.post(
  '/',
  authorizeRoles('Doctor'),
  createMedicalRecordValidation,
  validateRequest,
  medicalRecordController.createMedicalRecord
);

router.get(
  '/doctor/:doctorId/lab-reports',
  authorizeRoles('Doctor', 'Admin', 'Superintendent'),
  medicalRecordController.getDoctorLabReports
);

router.get(
  '/doctor/:doctorId',
  authorizeRoles('Doctor', 'Admin', 'Superintendent'),
  medicalRecordController.getDoctorMedicalRecords
);

router.put(
  '/lab-reports/:reportId',
  authorizeRoles('Doctor', 'Admin'),
  medicalRecordController.updateLabReport
);

router.get(
  '/patient/:patientId/lab-reports',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  medicalRecordController.getPatientLabReports
);

router.post(
  '/patient/:patientId/lab-reports',
  authorizeRoles('Doctor', 'Admin'),
  medicalRecordController.createLabReport
);

router.get(
  '/patient/:patientId/documents',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  medicalRecordController.getPatientDocuments
);

router.post(
  '/patient/:patientId/documents',
  authorizeRoles('Patient', 'Doctor'),
  medicalRecordController.uploadPatientDocument
);

router.get(
  '/patient/:patientId',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  medicalRecordController.getPatientMedicalHistory
);

router.get(
  '/:id',
  authorizeRoles('Patient', 'Doctor', 'Admin', 'Superintendent'),
  medicalRecordController.getMedicalRecordById
);

router.put(
  '/:id',
  authorizeRoles('Doctor'),
  updateMedicalRecordValidation,
  validateRequest,
  medicalRecordController.updateMedicalRecord
);

module.exports = router;
