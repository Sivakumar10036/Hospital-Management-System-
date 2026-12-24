const doctorService = require('../services/doctorService');

const createDoctor = async (req, res, next) => {
  try {
    const doctor = await doctorService.createDoctor(req.body);
    res.status(201).json({
      success: true,
      message: 'Doctor profile registered successfully',
      data: { doctor },
    });
  } catch (error) {
    next(error);
  }
};

const getAllDoctors = async (req, res, next) => {
  try {
    const doctors = await doctorService.getAllDoctors(req.query);
    res.status(200).json({
      success: true,
      count: doctors.length,
      data: { doctors },
    });
  } catch (error) {
    next(error);
  }
};

const initMyProfile = async (req, res, next) => {
  try {
    const doctor = await doctorService.initMyDoctorProfile(req.user, req.body || {});
    res.status(201).json({
      success: true,
      message: 'Doctor profile initialized',
      data: { doctor },
    });
  } catch (error) {
    next(error);
  }
};

const getMyProfile = async (req, res, next) => {
  try {
    const doctor = await doctorService.getMyDoctorProfile(req.user.userId);
    res.status(200).json({
      success: true,
      data: { doctor },
    });
  } catch (error) {
    next(error);
  }
};

const getDoctorById = async (req, res, next) => {
  try {
    const doctor = await doctorService.getDoctorById(req.params.id);
    res.status(200).json({
      success: true,
      data: { doctor },
    });
  } catch (error) {
    next(error);
  }
};

const getDoctorsBySpecialization = async (req, res, next) => {
  try {
    const doctors = await doctorService.getDoctorsBySpecialization(req.params.specialization);
    res.status(200).json({
      success: true,
      count: doctors.length,
      data: { doctors },
    });
  } catch (error) {
    next(error);
  }
};

const updateDoctor = async (req, res, next) => {
  try {
    const doctor = await doctorService.updateDoctor(req.params.id, req.body, req.user);
    res.status(200).json({
      success: true,
      message: 'Doctor profile updated successfully',
      data: { doctor },
    });
  } catch (error) {
    next(error);
  }
};

const deactivateDoctor = async (req, res, next) => {
  try {
    const doctor = await doctorService.deactivateDoctor(req.params.id);
    res.status(200).json({
      success: true,
      message: 'Doctor profile deactivated successfully',
      data: { doctor },
    });
  } catch (error) {
    next(error);
  }
};

const configureSchedule = async (req, res, next) => {
  try {
    const doctor = await doctorService.configureSchedule(
      req.params.id,
      req.body,
      req.user,
      req.token
    );
    res.status(200).json({
      success: true,
      message: 'Doctor schedule updated successfully',
      data: {
        doctorId: doctor.doctorId,
        availableDays: doctor.availableDays,
        workingHours: doctor.workingHours,
        slotDurationMinutes: doctor.slotDurationMinutes,
        isAvailable: doctor.isAvailable,
        unavailableDates: doctor.unavailableDates,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getDoctorSchedule = async (req, res, next) => {
  try {
    const includeAppointments = req.query.includeAppointments === 'true';
    const schedule = await doctorService.getDoctorSchedule(
      req.params.id,
      includeAppointments,
      req.token
    );
    res.status(200).json({
      success: true,
      data: { schedule },
    });
  } catch (error) {
    next(error);
  }
};

const getDoctorAppointments = async (req, res, next) => {
  try {
    const result = await doctorService.getDoctorAppointments(req.params.id, req.token);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createDoctor,
  initMyProfile,
  getAllDoctors,
  getMyProfile,
  getDoctorById,
  getDoctorsBySpecialization,
  updateDoctor,
  deactivateDoctor,
  configureSchedule,
  getDoctorSchedule,
  getDoctorAppointments,
};
