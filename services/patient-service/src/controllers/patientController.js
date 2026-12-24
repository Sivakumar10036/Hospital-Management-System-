const patientService = require('../services/patientService');

const createPatient = async (req, res, next) => {
  try {
    const patient = await patientService.createPatient(req.body, req.user);
    res.status(201).json({
      success: true,
      message: 'Patient profile created successfully',
      data: { patient },
    });
  } catch (error) {
    next(error);
  }
};

const getMyProfile = async (req, res, next) => {
  try {
    const patient = await patientService.getMyPatientProfile(req.user.userId);
    res.status(200).json({
      success: true,
      data: { patient },
    });
  } catch (error) {
    next(error);
  }
};

const getPatientById = async (req, res, next) => {
  try {
    const patient = await patientService.getPatientById(req.params.id, req.user);
    res.status(200).json({
      success: true,
      data: { patient },
    });
  } catch (error) {
    next(error);
  }
};

const updatePatient = async (req, res, next) => {
  try {
    const patient = await patientService.updatePatient(req.params.id, req.body, req.user);
    res.status(200).json({
      success: true,
      message: 'Patient profile updated successfully',
      data: { patient },
    });
  } catch (error) {
    next(error);
  }
};

const deactivatePatient = async (req, res, next) => {
  try {
    const patient = await patientService.deactivatePatient(req.params.id, req.user);
    res.status(200).json({
      success: true,
      message: 'Patient profile deactivated successfully',
      data: { patient },
    });
  } catch (error) {
    next(error);
  }
};

const getPatientAppointments = async (req, res, next) => {
  try {
    const result = await patientService.getPatientAppointments(req.params.id, req.user, req.token);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getAllPatients = async (_req, res, next) => {
  try {
    const patients = await patientService.getAllPatients();
    res.status(200).json({
      success: true,
      count: patients.length,
      data: { patients },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPatient,
  getAllPatients,
  getMyProfile,
  getPatientById,
  updatePatient,
  deactivatePatient,
  getPatientAppointments,
};
