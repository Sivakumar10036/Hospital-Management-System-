const appointmentService = require('../services/appointmentService');

const bookAppointment = async (req, res, next) => {
  try {
    const appointment = await appointmentService.bookAppointment(req.body, req.user, req.token);
    res.status(201).json({
      success: true,
      message: 'Appointment booked and confirmed successfully',
      data: { appointment },
    });
  } catch (error) {
    next(error);
  }
};

const getAppointmentById = async (req, res, next) => {
  try {
    const appointment = await appointmentService.getAppointmentById(req.params.id, req.user);
    res.status(200).json({
      success: true,
      data: { appointment },
    });
  } catch (error) {
    next(error);
  }
};

const getAppointmentsByPatient = async (req, res, next) => {
  try {
    const appointments = await appointmentService.getAppointmentsByPatient(
      req.params.patientId,
      req.user
    );
    res.status(200).json({
      success: true,
      count: appointments.length,
      data: { appointments },
    });
  } catch (error) {
    next(error);
  }
};

const getAppointmentsByDoctor = async (req, res, next) => {
  try {
    const appointments = await appointmentService.getAppointmentsByDoctor(req.params.doctorId);
    res.status(200).json({
      success: true,
      count: appointments.length,
      data: { appointments },
    });
  } catch (error) {
    next(error);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await appointmentService.cancelAppointment(
      req.params.id,
      req.body?.cancellationReason,
      req.user
    );
    res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully',
      data: { appointment },
    });
  } catch (error) {
    next(error);
  }
};

const rescheduleAppointment = async (req, res, next) => {
  try {
    const appointment = await appointmentService.rescheduleAppointment(
      req.params.id,
      req.body,
      req.user,
      req.token
    );
    res.status(200).json({
      success: true,
      message: 'Appointment rescheduled successfully',
      data: { appointment },
    });
  } catch (error) {
    next(error);
  }
};

const acceptAppointment = async (req, res, next) => {
  try {
    const appointment = await appointmentService.acceptAppointment(req.params.id, req.user);
    res.status(200).json({
      success: true,
      message: 'Appointment accepted and confirmed',
      data: { appointment },
    });
  } catch (error) {
    next(error);
  }
};

const rejectAppointment = async (req, res, next) => {
  try {
    const appointment = await appointmentService.rejectAppointment(
      req.params.id,
      req.body?.reason,
      req.user
    );
    res.status(200).json({
      success: true,
      message: 'Appointment rejected',
      data: { appointment },
    });
  } catch (error) {
    next(error);
  }
};

const suggestAlternativeSlot = async (req, res, next) => {
  try {
    const appointment = await appointmentService.suggestAlternativeSlot(
      req.params.id,
      req.body,
      req.user
    );
    res.status(200).json({
      success: true,
      message: 'Alternative slot proposed to patient',
      data: { appointment },
    });
  } catch (error) {
    next(error);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const appointment = await appointmentService.updateAppointmentStatus(
      req.params.id,
      req.body.status,
      req.user
    );
    res.status(200).json({
      success: true,
      message: 'Appointment status updated successfully',
      data: { appointment },
    });
  } catch (error) {
    next(error);
  }
};

const getAvailableSlots = async (req, res, next) => {
  try {
    const result = await appointmentService.getAvailableSlots(
      req.params.doctorId,
      req.query.date,
      req.token
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getAllAppointments = async (req, res, next) => {
  try {
    const appointments = await appointmentService.getAllAppointments(req.query);
    res.status(200).json({
      success: true,
      count: appointments.length,
      data: { appointments },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  bookAppointment,
  rescheduleAppointment,
  acceptAppointment,
  rejectAppointment,
  suggestAlternativeSlot,
  getAllAppointments,
  getAppointmentById,
  getAppointmentsByPatient,
  getAppointmentsByDoctor,
  cancelAppointment,
  updateAppointmentStatus,
  getAvailableSlots,
};
