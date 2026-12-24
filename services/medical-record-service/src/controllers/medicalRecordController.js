const medicalRecordService = require('../services/medicalRecordService');

const createMedicalRecord = async (req, res, next) => {
  try {
    const record = await medicalRecordService.createMedicalRecord(
      req.body,
      req.user,
      req.token,
      req.ip
    );
    res.status(201).json({
      success: true,
      message: 'Medical record created successfully',
      data: { record },
    });
  } catch (error) {
    next(error);
  }
};

const getMedicalRecordById = async (req, res, next) => {
  try {
    const record = await medicalRecordService.getMedicalRecordById(
      req.params.id,
      req.user,
      req.headers,
      req.ip
    );
    res.status(200).json({
      success: true,
      data: { record },
    });
  } catch (error) {
    next(error);
  }
};

const getPatientMedicalHistory = async (req, res, next) => {
  try {
    const result = await medicalRecordService.getPatientMedicalHistory(
      req.params.patientId,
      req.user,
      req.token,
      req.headers,
      req.ip
    );
    res.status(200).json({
      success: true,
      count: result.records.length,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const updateMedicalRecord = async (req, res, next) => {
  try {
    const record = await medicalRecordService.updateMedicalRecord(
      req.params.id,
      req.body,
      req.user,
      req.ip
    );
    res.status(200).json({
      success: true,
      message: 'Medical record updated successfully',
      data: { record },
    });
  } catch (error) {
    next(error);
  }
};

const getPatientLabReports = async (req, res, next) => {
  try {
    const reports = await medicalRecordService.getPatientLabReports(
      req.params.patientId,
      req.user,
      req.token,
      req.headers
    );
    res.status(200).json({ success: true, data: { reports } });
  } catch (error) {
    next(error);
  }
};

const createLabReport = async (req, res, next) => {
  try {
    const report = await medicalRecordService.createLabReport(
      req.params.patientId,
      req.body,
      req.user,
      req.token
    );
    res.status(201).json({ success: true, data: { report } });
  } catch (error) {
    next(error);
  }
};

const getPatientDocuments = async (req, res, next) => {
  try {
    const documents = await medicalRecordService.getPatientDocuments(
      req.params.patientId,
      req.user,
      req.token,
      req.headers
    );
    res.status(200).json({ success: true, data: { documents } });
  } catch (error) {
    next(error);
  }
};

const uploadPatientDocument = async (req, res, next) => {
  try {
    const document = await medicalRecordService.uploadPatientDocument(
      req.params.patientId,
      req.body,
      req.user,
      req.token
    );
    res.status(201).json({ success: true, message: 'Document uploaded', data: { document } });
  } catch (error) {
    next(error);
  }
};

const getDoctorMedicalRecords = async (req, res, next) => {
  try {
    const records = await medicalRecordService.getDoctorMedicalRecords(
      req.params.doctorId,
      req.user
    );
    res.status(200).json({ success: true, count: records.length, data: { records } });
  } catch (error) {
    next(error);
  }
};

const getDoctorLabReports = async (req, res, next) => {
  try {
    const reports = await medicalRecordService.getDoctorLabReports(req.params.doctorId);
    res.status(200).json({ success: true, data: { reports } });
  } catch (error) {
    next(error);
  }
};

const updateLabReport = async (req, res, next) => {
  try {
    const report = await medicalRecordService.updateLabReport(req.params.reportId, req.body);
    res.status(200).json({ success: true, message: 'Lab report updated', data: { report } });
  } catch (error) {
    next(error);
  }
};

const getAllMedicalRecordsOverview = async (req, res, next) => {
  try {
    const result = await medicalRecordService.getAllMedicalRecordsOverview(req.user);
    res.status(200).json({
      success: true,
      count: result.records.length,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getAllLabReports = async (_req, res, next) => {
  try {
    const reports = await medicalRecordService.getAllLabReports();
    res.status(200).json({ success: true, count: reports.length, data: { reports } });
  } catch (error) {
    next(error);
  }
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
