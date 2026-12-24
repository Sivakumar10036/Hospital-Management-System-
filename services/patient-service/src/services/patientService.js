const mongoose = require('mongoose');
const axios = require('axios');
const config = require('../config/env');
const { Patient } = require('../models/Patient');
const { AppError } = require('../middlewares/errorHandler');
const { canAccessPatient, canModifyPatient } = require('../middlewares/authMiddleware');
const { publishPatientEvent } = require('../events/patientPublisher');

/**
 * Finds a patient by MongoDB ObjectId or human-readable patientId (e.g. PAT-2026-XXXXXX).
 */
const findPatientByIdentifier = async (id) => {
  const query = mongoose.Types.ObjectId.isValid(id)
    ? { $or: [{ _id: id }, { patientId: id }] }
    : { patientId: id };

  const patient = await Patient.findOne(query);
  if (!patient) {
    throw new AppError('Patient profile not found', 404);
  }
  return patient;
};

/**
 * Creates a new patient profile.
 */
const createPatient = async (payload, currentUser) => {
  const targetUserId =
    currentUser.role === 'Patient'
      ? currentUser.userId
      : payload.userId || currentUser.userId;

  const existing = await Patient.findOne({
    $or: [{ userId: targetUserId }, { email: payload.email.toLowerCase() }],
  }).lean();

  if (existing) {
    throw new AppError('A patient profile already exists for this user or email', 409);
  }

  const patient = await Patient.create({
    userId: targetUserId,
    fullName: payload.fullName,
    dateOfBirth: payload.dateOfBirth,
    gender: payload.gender,
    phone: payload.phone,
    email: payload.email,
    address: payload.address,
    bloodGroup: payload.bloodGroup,
    emergencyContact: payload.emergencyContact,
  });

  publishPatientEvent('patient.created', {
    patientId: patient.patientId,
    userId: patient.userId,
    fullName: patient.fullName,
    email: patient.email,
  });

  return patient;
};

/**
 * Retrieves a patient profile by ID after enforcing ownership/role authorization.
 */
const getMyPatientProfile = async (userId) => {
  const patient = await Patient.findOne({ userId });
  if (!patient) {
    throw new AppError('Patient profile not found for this user', 404);
  }
  return patient;
};

const getPatientById = async (id, currentUser) => {
  const patient = await findPatientByIdentifier(id);

  if (!canAccessPatient(patient, currentUser)) {
    throw new AppError('You are not authorized to view this patient profile', 403);
  }

  return patient;
};

/**
 * Updates allowed fields on a patient profile.
 */
const updatePatient = async (id, updates, currentUser) => {
  const patient = await findPatientByIdentifier(id);

  if (!canModifyPatient(patient, currentUser)) {
    throw new AppError('You are not authorized to update this patient profile', 403);
  }

  if (!patient.isActive) {
    throw new AppError('Cannot update a deactivated patient profile', 400);
  }

  const allowedFields = [
    'fullName',
    'dateOfBirth',
    'gender',
    'phone',
    'email',
    'address',
    'bloodGroup',
    'emergencyContact',
    'profilePicture',
    'allergies',
    'chronicConditions',
  ];

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      if (field === 'address' || field === 'emergencyContact') {
        patient[field] = { ...patient[field].toObject(), ...updates[field] };
      } else {
        patient[field] = updates[field];
      }
    }
  }

  await patient.save();

  publishPatientEvent('patient.updated', {
    patientId: patient.patientId,
    userId: patient.userId,
    fullName: patient.fullName,
    email: patient.email,
  });

  return patient;
};

/**
 * Deactivates (soft-deletes) a patient profile.
 */
const deactivatePatient = async (id, currentUser) => {
  const patient = await findPatientByIdentifier(id);

  if (!['Admin', 'Superintendent'].includes(currentUser.role)) {
    throw new AppError('Only Admin or Superintendent can deactivate a patient profile', 403);
  }

  if (!patient.isActive) {
    throw new AppError('Patient profile is already deactivated', 400);
  }

  patient.isActive = false;
  patient.deactivatedAt = new Date();
  await patient.save();

  publishPatientEvent('patient.deactivated', {
    patientId: patient.patientId,
    userId: patient.userId,
  });

  return patient;
};

/**
 * Fetches appointment history for a patient via the Appointment Service REST API.
 */
const getPatientAppointments = async (id, currentUser, authToken) => {
  const patient = await findPatientByIdentifier(id);

  if (!canAccessPatient(patient, currentUser)) {
    throw new AppError('You are not authorized to view this patient\'s appointments', 403);
  }

  try {
    const response = await axios.get(
      `${config.appointmentServiceUrl}/appointments/patient/${patient.patientId}`,
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        timeout: 5000,
      }
    );

    return {
      patientId: patient.patientId,
      appointments: response.data?.data?.appointments || response.data?.data || response.data,
    };
  } catch (error) {
    if (error.response) {
      throw new AppError(
        error.response.data?.message || 'Failed to retrieve appointments from Appointment Service',
        error.response.status
      );
    }
    throw new AppError('Appointment Service is currently unavailable', 503);
  }
};

const getAllPatients = async () => {
  return Patient.find({}).sort({ createdAt: -1 }).lean();
};

module.exports = {
  createPatient,
  getAllPatients,
  getMyPatientProfile,
  getPatientById,
  updatePatient,
  deactivatePatient,
  getPatientAppointments,
};
