const express = require('express');
const billingController = require('../controllers/billingController');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');
const {
  createBillValidation,
  createPaymentValidation,
} = require('../validators/billingValidator');
const validateRequest = require('../middlewares/validateRequest');

const router = express.Router();

router.use(authenticate);

// Bills APIs
router.get(
  '/bills',
  authorizeRoles('Admin', 'Superintendent'),
  billingController.getAllBills
);

router.post(
  '/bills',
  authorizeRoles('Admin', 'Superintendent'),
  createBillValidation,
  validateRequest,
  billingController.createBill
);

router.get(
  '/bills/doctor/:doctorId',
  authorizeRoles('Doctor', 'Admin', 'Superintendent'),
  billingController.getBillsByDoctor
);

router.get(
  '/bills/patient/:patientId',
  authorizeRoles('Patient', 'Admin', 'Superintendent'),
  billingController.getBillsByPatient
);

router.get(
  '/bills/:id',
  authorizeRoles('Patient', 'Admin', 'Superintendent'),
  billingController.getBillById
);

// Payments APIs
router.get(
  '/payments',
  authorizeRoles('Admin', 'Superintendent'),
  billingController.getAllPayments
);

router.post(
  '/payments',
  authorizeRoles('Patient', 'Admin', 'Superintendent'),
  createPaymentValidation,
  validateRequest,
  billingController.createPayment
);

router.get(
  '/payments/patient/:patientId',
  authorizeRoles('Patient', 'Admin', 'Superintendent'),
  billingController.getPaymentsByPatient
);

router.get(
  '/payments/:id',
  authorizeRoles('Patient', 'Admin', 'Superintendent'),
  billingController.getPaymentById
);

module.exports = router;
