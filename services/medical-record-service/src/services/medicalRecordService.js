const mongoose = require('mongoose');
const axios = require('axios');
const config = require('../config/env');
const MedicalRecord = require('../models/MedicalRecord');
const { LabReport, PatientDocument } = require('../models/LabReport');
const { AuditLog } = require('../models/AuditLog');
const { publishClinicalEvent } = require('../config/rabbitmq');
const { AppError } = require('../middlewares/errorHandler');
const { checkReadAuthorization } = require('../middlewares/authMiddleware');

const writeAuditLog = async ({
  recordId = null,
  patientId = null,
  action,
  user,
  reason = null,
  ipAddress = null,
}) => {
  try {
    await AuditLog.create({
      recordId,
      patientId,
      action,
      performedByUserId: user.userId,
      performedByRole: user.role,
      reason,
      ipAddress,
    });
  } catch (error) {
    console.error(`[Medical Record Service] Audit log write failed: ${error.message}`);
  }
};

const fetchPatientProfile = async (patientId, authToken) => {
  try {
    const response = await axios.get(`${config.patientServiceUrl}/patients/${patientId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
      timeout: 5000,
    });
    return response.data?.data?.patient;
  } catch (error) {
    if (error.response) {
      throw new AppError(
        error.response.data?.message || 'Invalid or inaccessible patientId',
        error.response.status
      );
    }
    throw new AppError('Patient Service is currently unavailable', 503);
  }
};

const fetchDoctorProfile = async (doctorId, authToken) => {
  try {
    const response = await axios.get(`${config.doctorServiceUrl}/doctors/${doctorId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
      timeout: 5000,
    });
    return response.data?.data?.doctor;
  } catch (error) {
    if (error.response) {
      throw new AppError(
        error.response.data?.message || 'Invalid doctorId',
        error.response.status
      );
    }
    throw new AppError('Doctor Service is currently unavailable', 503);
  }
};

const findRecordByIdentifier = async (id) => {
  const query = mongoose.Types.ObjectId.isValid(id)
    ? { $or: [{ _id: id }, { recordId: id }] }
    : { recordId: id };

  const record = await MedicalRecord.findOne(query);
  if (!record) {
    throw new AppError('Medical record not found', 404);
  }
  return record;
};

/**
 * Creates a new medical record (Doctor only), validating patient and doctor via their services.
 */
const createMedicalRecord = async (payload, currentUser, authToken, ipAddress) => {
  const [patient, doctor] = await Promise.all([
    fetchPatientProfile(payload.patientId, authToken),
    fetchDoctorProfile(payload.doctorId, authToken),
  ]);

  if (!patient || !patient.isActive) {
    throw new AppError('Patient profile not found or is deactivated', 404);
  }

  if (!doctor || !doctor.isActive) {
    throw new AppError('Doctor profile not found or is deactivated', 404);
  }

  if (doctor.userId !== currentUser.userId) {
    await writeAuditLog({
      patientId: patient.patientId,
      action: 'ACCESS_DENIED',
      user: currentUser,
      reason: 'Doctor attempted to create medical record under another doctorId',
      ipAddress,
    });
    throw new AppError('You can only create medical records under your own Doctor ID', 403);
  }

  const record = await MedicalRecord.create({
    patientId: patient.patientId,
    patientUserId: patient.userId,
    doctorId: doctor.doctorId,
    doctorUserId: doctor.userId,
    appointmentId: payload.appointmentId || null,
    diagnosis: payload.diagnosis,
    symptoms: payload.symptoms,
    prescription: payload.prescription || [],
    prescriptionStatus: payload.prescriptionStatus || 'ACTIVE',
    status: payload.status || 'COMPLETED',
    chiefComplaint: payload.chiefComplaint || '',
    clinicalObservations: payload.clinicalObservations || '',
    doctorsNotes: payload.doctorsNotes || '',
    followUpDate: payload.followUpDate || '',
    vitals: payload.vitals || {},
    allergies: payload.allergies || [],
    chronicConditions: payload.chronicConditions || [],
    treatmentDetails: payload.treatmentDetails,
    recordDate: payload.recordDate || new Date(),
  });

  if ((record.prescription || []).length > 0 && record.prescriptionStatus === 'ACTIVE') {
    publishClinicalEvent(
      'prescription.created',
      {
        recordId: record.recordId,
        patientId: record.patientId,
        patientUserId: record.patientUserId,
        doctorId: record.doctorId,
        doctorName: doctor.fullName,
      },
      'PrescriptionCreated'
    );
  }

  await writeAuditLog({
    recordId: record.recordId,
    patientId: record.patientId,
    action: 'CREATE',
    user: currentUser,
    reason: 'Doctor created clinical medical record',
    ipAddress,
  });

  return record;
};

/**
 * Retrieves a single medical record with strict authorization and audit logging.
 */
const getMedicalRecordById = async (id, currentUser, headers, ipAddress) => {
  const record = await findRecordByIdentifier(id);
  const authCheck = checkReadAuthorization(currentUser, headers, record.patientUserId);

  if (!authCheck.allowed) {
    await writeAuditLog({
      recordId: record.recordId,
      patientId: record.patientId,
      action: 'ACCESS_DENIED',
      user: currentUser,
      reason: authCheck.reason,
      ipAddress,
    });
    throw new AppError(authCheck.reason, 403);
  }

  await writeAuditLog({
    recordId: record.recordId,
    patientId: record.patientId,
    action: 'READ',
    user: currentUser,
    reason: authCheck.reason,
    ipAddress,
  });

  return record;
};

/**
 * Retrieves a patient's medical history after validating patient reference & authorization.
 */
const getPatientMedicalHistory = async (patientId, currentUser, authToken, headers, ipAddress) => {
  const patient = await fetchPatientProfile(patientId, authToken);
  const resolvedPatientId = patient?.patientId || patientId;
  const authCheck = checkReadAuthorization(currentUser, headers, patient?.userId);

  if (!authCheck.allowed) {
    await writeAuditLog({
      patientId: resolvedPatientId,
      action: 'ACCESS_DENIED',
      user: currentUser,
      reason: authCheck.reason,
      ipAddress,
    });
    throw new AppError(authCheck.reason, 403);
  }

  const records = await MedicalRecord.find({ patientId: resolvedPatientId }).sort({
    recordDate: -1,
    createdAt: -1,
  });

  await writeAuditLog({
    patientId: resolvedPatientId,
    action: 'READ_HISTORY',
    user: currentUser,
    reason: authCheck.reason,
    ipAddress,
  });

  return {
    patientId: resolvedPatientId,
    records,
  };
};

/**
 * Updates diagnosis, symptoms, prescription, or treatmentDetails (attending Doctor only).
 */
const updateMedicalRecord = async (id, updates, currentUser, ipAddress) => {
  const record = await findRecordByIdentifier(id);

  if (record.doctorUserId !== currentUser.userId) {
    await writeAuditLog({
      recordId: record.recordId,
      patientId: record.patientId,
      action: 'ACCESS_DENIED',
      user: currentUser,
      reason: 'Doctor attempted to modify a record created by another doctor',
      ipAddress,
    });
    throw new AppError('Only the creating doctor can update this medical record', 403);
  }

  const allowedFields = ['diagnosis', 'symptoms', 'prescription', 'treatmentDetails'];
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      record[field] = updates[field];
    }
  }

  await record.save();

  await writeAuditLog({
    recordId: record.recordId,
    patientId: record.patientId,
    action: 'UPDATE',
    user: currentUser,
    reason: 'Doctor updated diagnosis/prescription/treatment',
    ipAddress,
  });

  return record;
};

const getPatientLabReports = async (patientId, currentUser, authToken, headers) => {
  const patient = await fetchPatientProfile(patientId, authToken);
  const resolvedPatientId = patient?.patientId || patientId;
  const authCheck = checkReadAuthorization(currentUser, headers, patient?.userId);
  if (!authCheck.allowed) {
    throw new AppError(authCheck.reason, 403);
  }
  return LabReport.find({ patientId: resolvedPatientId }).sort({ testDate: -1 });
};

const getDoctorMedicalRecords = async (doctorId, currentUser) => {
  const filter = { doctorId };
  if (currentUser.role === 'Doctor') {
    filter.doctorUserId = currentUser.userId;
  }
  return MedicalRecord.find(filter).sort({ recordDate: -1, createdAt: -1 });
};

const getDoctorLabReports = async (doctorId) => {
  return LabReport.find({ requestedByDoctor: doctorId }).sort({ testDate: -1 });
};

const updateLabReport = async (reportId, updates) => {
  const report = await LabReport.findOne({ reportId });
  if (!report) throw new AppError('Lab report not found', 404);

  if (updates.status !== undefined) report.status = updates.status;
  if (updates.resultSummary !== undefined) report.resultSummary = updates.resultSummary;
  await report.save();

  if (report.status === 'COMPLETED') {
    publishClinicalEvent(
      'lab_report.ready',
      {
        reportId: report.reportId,
        testName: report.testName,
        patientId: report.patientId,
        patientUserId: report.patientUserId,
        doctorId: report.requestedByDoctor,
      },
      'LabReportReady'
    );
  }

  return report;
};

const createLabReport = async (patientId, payload, currentUser, authToken) => {
  const patient = await fetchPatientProfile(patientId, authToken);
  return LabReport.create({
    patientId: patient.patientId,
    patientUserId: patient.userId,
    testName: payload.testName,
    testType: payload.testType || 'General',
    requestedByDoctor: payload.requestedByDoctor || currentUser.userId,
    clinicalInstructions: payload.clinicalInstructions || '',
    testDate: payload.testDate || new Date(),
    status: payload.status || 'PENDING',
    resultSummary: payload.resultSummary || '',
  });
};

const getPatientDocuments = async (patientId, currentUser, authToken, headers) => {
  const patient = await fetchPatientProfile(patientId, authToken);
  const resolvedPatientId = patient?.patientId || patientId;
  const authCheck = checkReadAuthorization(currentUser, headers, patient?.userId);
  if (!authCheck.allowed) {
    throw new AppError(authCheck.reason, 403);
  }
  return PatientDocument.find({ patientId: resolvedPatientId }).sort({ createdAt: -1 });
};

const uploadPatientDocument = async (patientId, payload, currentUser, authToken) => {
  const patient = await fetchPatientProfile(patientId, authToken);
  if (currentUser.role === 'Patient' && patient.userId !== currentUser.userId) {
    throw new AppError('You can only upload documents to your own medical profile', 403);
  }
  return PatientDocument.create({
    patientId: patient.patientId,
    patientUserId: patient.userId,
    title: payload.title,
    fileType: payload.fileType || 'text/plain',
    fileContent: payload.fileContent,
    uploadedByUserId: currentUser.userId,
  });
};

const getAllMedicalRecordsOverview = async (currentUser) => {
  await writeAuditLog({
    action: 'EXECUTIVE_OVERVIEW_ACCESS',
    user: currentUser,
    reason: 'Hospital-wide clinical records & audit monitoring',
  });
  const [records, auditLogs] = await Promise.all([
    MedicalRecord.find({}).sort({ recordDate: -1 }).limit(200).lean(),
    AuditLog.find({}).sort({ createdAt: -1 }).limit(100).lean(),
  ]);
  return { records, auditLogs };
};

const getAllLabReports = async () => {
  return LabReport.find({}).sort({ testDate: -1, createdAt: -1 }).limit(200).lean();
};

module.exports = {
  createMedicalRecord,
  getAllMedicalRecordsOverview,
  getMedicalRecordById,
  getPatientMedicalHistory,
  getDoctorMedicalRecords,
  updateMedicalRecord,
  getPatientLabReports,
  getDoctorLabReports,
  getAllLabReports,
  updateLabReport,
  createLabReport,
  getPatientDocuments,
  uploadPatientDocument,
};
