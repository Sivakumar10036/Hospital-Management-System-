const mongoose = require('mongoose');
const axios = require('axios');
const config = require('../config/env');
const { Appointment } = require('../models/Appointment');
const { AppError } = require('../middlewares/errorHandler');
const { enqueueOutboxEvent } = require('../events/outboxRelay');

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ACTIVE_STATUSES = ['PENDING', 'CONFIRMED', 'COMPLETED'];

const toMinutes = (hhmm) => {
  const [hours, minutes] = hhmm.split(':').map(Number);
  return hours * 60 + minutes;
};

const toHHMM = (totalMinutes) => {
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const minutes = String(totalMinutes % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
};

const getWeekdayName = (dateStr) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return WEEKDAYS[utcDate.getUTCDay()];
};

const findAppointmentByIdentifier = async (id) => {
  const query = mongoose.Types.ObjectId.isValid(id)
    ? { $or: [{ _id: id }, { appointmentId: id }] }
    : { appointmentId: id };

  const appointment = await Appointment.findOne(query);
  if (!appointment) {
    throw new AppError('Appointment not found', 404);
  }
  return appointment;
};

/**
 * Fetches a doctor's schedule from the Doctor Service via REST API.
 */
const fetchDoctorSchedule = async (doctorId, authToken) => {
  try {
    const response = await axios.get(`${config.doctorServiceUrl}/doctors/${doctorId}/schedule`, {
      headers: { Authorization: `Bearer ${authToken}` },
      timeout: 5000,
    });
    return response.data?.data?.schedule;
  } catch (error) {
    if (error.response) {
      throw new AppError(
        error.response.data?.message || 'Doctor not found or schedule unavailable',
        error.response.status
      );
    }
    throw new AppError('Doctor Service is currently unavailable. Cannot verify doctor availability.', 503);
  }
};

/**
 * Validates requested date and time window against the doctor's schedule.
 */
const validateDoctorAvailability = (schedule, appointmentDate, startTime, endTime) => {
  if (!schedule || !schedule.isAvailable) {
    throw new AppError('Doctor is currently not accepting appointments', 400);
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  if (appointmentDate < todayStr) {
    throw new AppError('Appointment date cannot be in the past', 400);
  }

  if (toMinutes(startTime) >= toMinutes(endTime)) {
    throw new AppError('Start time must be earlier than end time', 400);
  }

  const weekday = getWeekdayName(appointmentDate);
  if (!Array.isArray(schedule.availableDays) || !schedule.availableDays.includes(weekday)) {
    throw new AppError(`Doctor is not available on ${weekday}s`, 400);
  }

  const isOnLeave = (schedule.unavailableDates || []).some(
    (entry) => new Date(entry.date).toISOString().slice(0, 10) === appointmentDate
  );
  if (isOnLeave) {
    throw new AppError(`Doctor is unavailable / on leave on ${appointmentDate}`, 400);
  }

  const workStart = toMinutes(schedule.workingHours.start);
  const workEnd = toMinutes(schedule.workingHours.end);
  if (toMinutes(startTime) < workStart || toMinutes(endTime) > workEnd) {
    throw new AppError(
      `Requested time must fall within doctor's working hours (${schedule.workingHours.start} - ${schedule.workingHours.end})`,
      400
    );
  }

  const isBlocked = (schedule.blockedSlots || []).some(
    (b) => b.date === appointmentDate && toMinutes(startTime) < toMinutes(b.endTime) && toMinutes(endTime) > toMinutes(b.startTime)
  );
  if (isBlocked) {
    throw new AppError('This time slot has been blocked by the doctor', 400);
  }
};

/**
 * Books a new appointment after verifying doctor availability and preventing double-booking.
 */
const bookAppointment = async (payload, currentUser, authToken) => {
  const { patientId, doctorId, appointmentDate, startTime, endTime, reason, consultationType } = payload;

  const schedule = await fetchDoctorSchedule(doctorId, authToken);
  validateDoctorAvailability(schedule, appointmentDate, startTime, endTime);

  const overlapping = await Appointment.findOne({
    doctorId: schedule.doctorId || doctorId,
    appointmentDate,
    status: { $in: ACTIVE_STATUSES },
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  }).lean();

  if (overlapping) {
    throw new AppError('This time slot overlaps with an existing appointment for the doctor', 409);
  }

  const initialStatus = currentUser.role === 'Patient' ? 'PENDING' : 'CONFIRMED';

  const appointment = await Appointment.create({
    patientId,
    patientUserId: currentUser.userId,
    doctorId: schedule.doctorId || doctorId,
    doctorUserId: schedule.userId || null,
    appointmentDate,
    startTime,
    endTime,
    reason,
    consultationType: consultationType || 'In-person',
    status: initialStatus,
  });

  await enqueueOutboxEvent('AppointmentBooked', 'appointment.booked', {
    appointmentId: appointment.appointmentId,
    patientId: appointment.patientId,
    patientUserId: appointment.patientUserId,
    doctorId: appointment.doctorId,
    doctorUserId: appointment.doctorUserId,
    appointmentDate: appointment.appointmentDate,
    startTime: appointment.startTime,
    endTime: appointment.endTime,
    status: appointment.status,
  });

  return appointment;
};

const getAppointmentById = async (id, currentUser) => {
  const appointment = await findAppointmentByIdentifier(id);

  if (currentUser.role === 'Patient' && appointment.patientUserId !== currentUser.userId) {
    throw new AppError('You are not authorized to view this appointment', 403);
  }

  return appointment;
};

const getAppointmentsByPatient = async (patientId, currentUser) => {
  const appointments = await Appointment.find({ patientId }).sort({
    appointmentDate: -1,
    startTime: -1,
  });

  if (currentUser.role === 'Patient') {
    const unauthorized = appointments.some((apt) => apt.patientUserId !== currentUser.userId);
    if (unauthorized) {
      throw new AppError('You are not authorized to view another patient\'s appointments', 403);
    }
  }

  return appointments;
};

const getAppointmentsByDoctor = async (doctorId) => {
  return Appointment.find({ doctorId }).sort({ appointmentDate: 1, startTime: 1 });
};

/**
 * Cancels an appointment atomically and publishes an AppointmentCancelled outbox event.
 */
const cancelAppointment = async (id, cancellationReason, currentUser) => {
  const existing = await findAppointmentByIdentifier(id);

  if (currentUser.role === 'Patient' && existing.patientUserId !== currentUser.userId) {
    throw new AppError('You are not authorized to cancel this appointment', 403);
  }

  const updated = await Appointment.findOneAndUpdate(
    {
      _id: existing._id,
      status: { $in: ['PENDING', 'CONFIRMED'] },
    },
    {
      $set: {
        status: 'CANCELLED',
        cancellationReason: cancellationReason || 'Cancelled by user',
        cancelledBy: currentUser.userId,
      },
    },
    { new: true }
  );

  if (!updated) {
    throw new AppError(`Appointment cannot be cancelled because its status is '${existing.status}'`, 400);
  }

  await enqueueOutboxEvent('AppointmentCancelled', 'appointment.cancelled', {
    appointmentId: updated.appointmentId,
    patientId: updated.patientId,
    patientUserId: updated.patientUserId,
    doctorId: updated.doctorId,
    appointmentDate: updated.appointmentDate,
    startTime: updated.startTime,
    endTime: updated.endTime,
    cancellationReason: updated.cancellationReason,
  });

  return updated;
};

/**
 * Updates appointment status (Doctor, Admin, Superintendent).
 */
const verifyDoctorOwnership = (appointment, currentUser) => {
  if (
    currentUser.role === 'Doctor' &&
    appointment.doctorUserId &&
    appointment.doctorUserId !== currentUser.userId
  ) {
    throw new AppError('You are not authorized to modify another doctor\'s appointment', 403);
  }
};

const acceptAppointment = async (id, currentUser) => {
  const existing = await findAppointmentByIdentifier(id);
  verifyDoctorOwnership(existing, currentUser);

  const updated = await Appointment.findOneAndUpdate(
    { _id: existing._id, status: 'PENDING' },
    { $set: { status: 'CONFIRMED' } },
    { new: true }
  );

  if (!updated) {
    throw new AppError(`Appointment cannot be accepted because its status is '${existing.status}'`, 400);
  }

  await enqueueOutboxEvent('AppointmentConfirmed', 'appointment.confirmed', {
    appointmentId: updated.appointmentId,
    patientId: updated.patientId,
    patientUserId: updated.patientUserId,
    doctorId: updated.doctorId,
    doctorUserId: updated.doctorUserId,
    appointmentDate: updated.appointmentDate,
    startTime: updated.startTime,
  });

  return updated;
};

const rejectAppointment = async (id, reason, currentUser) => {
  const existing = await findAppointmentByIdentifier(id);
  verifyDoctorOwnership(existing, currentUser);

  const updated = await Appointment.findOneAndUpdate(
    { _id: existing._id, status: { $in: ['PENDING', 'CONFIRMED'] } },
    {
      $set: {
        status: 'REJECTED',
        cancellationReason: reason || 'Rejected by doctor',
        cancelledBy: currentUser.userId,
      },
    },
    { new: true }
  );

  if (!updated) {
    throw new AppError(`Appointment cannot be rejected because its status is '${existing.status}'`, 400);
  }

  await enqueueOutboxEvent('AppointmentRejected', 'appointment.rejected', {
    appointmentId: updated.appointmentId,
    patientId: updated.patientId,
    patientUserId: updated.patientUserId,
    doctorId: updated.doctorId,
    appointmentDate: updated.appointmentDate,
    cancellationReason: updated.cancellationReason,
  });

  return updated;
};

const suggestAlternativeSlot = async (id, proposedSlot, currentUser) => {
  const existing = await findAppointmentByIdentifier(id);
  verifyDoctorOwnership(existing, currentUser);

  const updated = await Appointment.findByIdAndUpdate(
    existing._id,
    { $set: { proposedSlot } },
    { new: true }
  );

  await enqueueOutboxEvent('AppointmentSlotSuggested', 'appointment.rescheduled', {
    appointmentId: updated.appointmentId,
    patientId: updated.patientId,
    patientUserId: updated.patientUserId,
    doctorId: updated.doctorId,
    appointmentDate: proposedSlot.appointmentDate,
    startTime: proposedSlot.startTime,
  });

  return updated;
};

const updateAppointmentStatus = async (id, status, currentUser) => {
  const existing = await findAppointmentByIdentifier(id);
  verifyDoctorOwnership(existing, currentUser);

  if (existing.status === 'CANCELLED') {
    throw new AppError('Cannot change status of a cancelled appointment', 400);
  }

  const updated = await Appointment.findByIdAndUpdate(
    existing._id,
    { $set: { status } },
    { new: true, runValidators: true }
  );

  if (status === 'CANCELLED') {
    await enqueueOutboxEvent('AppointmentCancelled', 'appointment.cancelled', {
      appointmentId: updated.appointmentId,
      patientId: updated.patientId,
      patientUserId: updated.patientUserId,
      doctorId: updated.doctorId,
      appointmentDate: updated.appointmentDate,
      startTime: updated.startTime,
      endTime: updated.endTime,
      cancellationReason: `Status updated to CANCELLED by ${currentUser.role}`,
    });
  } else if (status === 'COMPLETED') {
    await enqueueOutboxEvent('AppointmentCompleted', 'appointment.completed', {
      appointmentId: updated.appointmentId,
      patientId: updated.patientId,
      patientUserId: updated.patientUserId,
      doctorId: updated.doctorId,
      appointmentDate: updated.appointmentDate,
      startTime: updated.startTime,
      endTime: updated.endTime,
      completedBy: currentUser.userId,
    });
  }

  return updated;
};

/**
 * Computes available appointment slots for a doctor on a given YYYY-MM-DD date.
 */
const getAvailableSlots = async (doctorId, date, authToken) => {
  const schedule = await fetchDoctorSchedule(doctorId, authToken);
  const resolvedDoctorId = schedule.doctorId || doctorId;

  if (!schedule.isAvailable) {
    return { doctorId: resolvedDoctorId, date, availableSlots: [], reason: 'Doctor is currently unavailable' };
  }

  const weekday = getWeekdayName(date);
  if (!Array.isArray(schedule.availableDays) || !schedule.availableDays.includes(weekday)) {
    return { doctorId: resolvedDoctorId, date, availableSlots: [], reason: `Doctor does not work on ${weekday}s` };
  }

  const isOnLeave = (schedule.unavailableDates || []).some(
    (entry) => new Date(entry.date).toISOString().slice(0, 10) === date
  );
  if (isOnLeave) {
    return { doctorId: resolvedDoctorId, date, availableSlots: [], reason: 'Doctor is on leave on this date' };
  }

  const slotDuration = schedule.slotDurationMinutes || 30;
  const startMin = toMinutes(schedule.workingHours.start);
  const endMin = toMinutes(schedule.workingHours.end);

  const booked = await Appointment.find({
    doctorId: resolvedDoctorId,
    appointmentDate: date,
    status: { $in: ACTIVE_STATUSES },
  })
    .select('startTime endTime')
    .lean();

  const availableSlots = [];
  const allSlots = [];
  for (let current = startMin; current + slotDuration <= endMin; current += slotDuration) {
    const slotStart = toHHMM(current);
    const slotEnd = toHHMM(current + slotDuration);

    const isBooked = booked.some(
      (b) => toMinutes(b.startTime) < current + slotDuration && toMinutes(b.endTime) > current
    );
    const isBlocked = (schedule.blockedSlots || []).some(
      (b) => b.date === date && toMinutes(b.startTime) < current + slotDuration && toMinutes(b.endTime) > current
    );
    const isBreak =
      schedule.breakTime?.start &&
      schedule.breakTime?.end &&
      toMinutes(schedule.breakTime.start) < current + slotDuration &&
      toMinutes(schedule.breakTime.end) > current;

    const available = !isBooked && !isBlocked && !isBreak;
    const statusReason = isBooked
      ? 'Booked'
      : isBlocked
        ? 'Blocked'
        : isBreak
          ? 'Break'
          : 'Available';

    allSlots.push({
      startTime: slotStart,
      endTime: slotEnd,
      available,
      reason: statusReason,
    });

    if (available) {
      availableSlots.push({ startTime: slotStart, endTime: slotEnd });
    }
  }

  return {
    doctorId: resolvedDoctorId,
    date,
    slotDurationMinutes: slotDuration,
    availableSlots,
    allSlots,
  };
};

const rescheduleAppointment = async (id, payload, currentUser, authToken) => {
  const existing = await findAppointmentByIdentifier(id);

  if (currentUser.role === 'Patient' && existing.patientUserId !== currentUser.userId) {
    throw new AppError('You are not authorized to reschedule this appointment', 403);
  }

  if (!['PENDING', 'CONFIRMED'].includes(existing.status)) {
    throw new AppError(`Cannot reschedule appointment with status '${existing.status}'`, 400);
  }

  const { appointmentDate, startTime, endTime } = payload;
  const schedule = await fetchDoctorSchedule(existing.doctorId, authToken);
  validateDoctorAvailability(schedule, appointmentDate, startTime, endTime);

  const overlapping = await Appointment.findOne({
    _id: { $ne: existing._id },
    doctorId: existing.doctorId,
    appointmentDate,
    status: { $in: ACTIVE_STATUSES },
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  }).lean();

  if (overlapping) {
    throw new AppError('The requested reschedule slot overlaps with an existing appointment', 409);
  }

  const updated = await Appointment.findOneAndUpdate(
    { _id: existing._id, status: { $in: ['PENDING', 'CONFIRMED'] } },
    { $set: { appointmentDate, startTime, endTime } },
    { new: true, runValidators: true }
  );

  await enqueueOutboxEvent('AppointmentRescheduled', 'appointment.rescheduled', {
    appointmentId: updated.appointmentId,
    patientId: updated.patientId,
    patientUserId: updated.patientUserId,
    doctorId: updated.doctorId,
    appointmentDate: updated.appointmentDate,
    startTime: updated.startTime,
    endTime: updated.endTime,
  });

  return updated;
};

const getAllAppointments = async (query = {}) => {
  const filter = {};
  if (query.doctorId) filter.doctorId = query.doctorId;
  if (query.patientId) filter.patientId = query.patientId;
  if (query.status) filter.status = query.status;
  if (query.date) {
    filter.appointmentDate = query.date;
  } else if (query.fromDate || query.toDate) {
    filter.appointmentDate = {};
    if (query.fromDate) filter.appointmentDate.$gte = query.fromDate;
    if (query.toDate) filter.appointmentDate.$lte = query.toDate;
  }

  return Appointment.find(filter).sort({ appointmentDate: -1, startTime: 1 }).lean();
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
  validateDoctorAvailability,
};
