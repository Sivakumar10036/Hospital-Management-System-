const mongoose = require('mongoose');
const axios = require('axios');
const config = require('../config/env');
const { Doctor } = require('../models/Doctor');
const { AppError } = require('../middlewares/errorHandler');
const { canModifyDoctor } = require('../middlewares/authMiddleware');
const { publishDoctorEvent } = require('../events/doctorPublisher');

const findDoctorByIdentifier = async (id) => {
  const query = mongoose.Types.ObjectId.isValid(id)
    ? { $or: [{ _id: id }, { doctorId: id }] }
    : { doctorId: id };

  const doctor = await Doctor.findOne(query);
  if (!doctor) {
    throw new AppError('Doctor profile not found', 404);
  }
  return doctor;
};

const validateWorkingHoursOrder = (start, end) => {
  if (start && end && start >= end) {
    throw new AppError('Working hours start time must be earlier than end time', 400);
  }
};

const createDoctor = async (payload) => {
  const existing = await Doctor.findOne({
    $or: [{ userId: payload.userId }, { email: payload.email.toLowerCase() }],
  }).lean();

  if (existing) {
    throw new AppError('A doctor profile already exists for this user or email', 409);
  }

  if (payload.workingHours) {
    validateWorkingHoursOrder(payload.workingHours.start, payload.workingHours.end);
  }

  const doctor = await Doctor.create(payload);

  publishDoctorEvent('doctor.created', {
    doctorId: doctor.doctorId,
    userId: doctor.userId,
    fullName: doctor.fullName,
    specialization: doctor.specialization,
  });

  return doctor;
};

const getAllDoctors = async (query = {}) => {
  const filter = { isActive: true };
  if (query.name) {
    filter.fullName = { $regex: query.name, $options: 'i' };
  }
  if (query.specialization) {
    filter.specialization = { $regex: query.specialization, $options: 'i' };
  }
  if (query.department) {
    filter.department = { $regex: query.department, $options: 'i' };
  }
  if (query.consultationType) {
    filter.consultationType = { $in: [query.consultationType, 'Both'] };
  }
  if (query.isAvailable !== undefined && query.isAvailable !== '') {
    filter.isAvailable = query.isAvailable === 'true';
  }
  return Doctor.find(filter).sort({ createdAt: -1 });
};

const initMyDoctorProfile = async (user, payload = {}) => {
  const existing = await Doctor.findOne({ userId: user.userId });
  if (existing) return existing;

  const specialization =
    payload.specialization ||
    (Array.isArray(user.approvedDepartments) && user.approvedDepartments[0]) ||
    'General Medicine';

  const doctor = await Doctor.create({
    userId: user.userId,
    fullName: payload.fullName || (user.name?.startsWith('Dr.') ? user.name : `Dr. ${user.name || 'Doctor'}`),
    specialization,
    department: specialization,
    qualification: payload.qualification || 'MBBS, MD',
    experience: payload.experience ?? 1,
    phone: payload.phone || '+91-9000000000',
    email: user.email,
    consultationFee: payload.consultationFee ?? 500,
  });

  publishDoctorEvent('doctor.created', {
    doctorId: doctor.doctorId,
    userId: doctor.userId,
    fullName: doctor.fullName,
    specialization: doctor.specialization,
  });

  return doctor;
};

const getMyDoctorProfile = async (userId) => {
  const doctor = await Doctor.findOne({ userId });
  if (!doctor) {
    throw new AppError('Doctor profile not found for this user', 404);
  }
  return doctor;
};

const getDoctorById = async (id) => {
  const doctor = await findDoctorByIdentifier(id);
  return doctor;
};

const getDoctorsBySpecialization = async (specialization) => {
  return Doctor.find({
    isActive: true,
    specialization: { $regex: specialization, $options: 'i' },
  }).sort({ experience: -1 });
};

const updateDoctor = async (id, updates, currentUser) => {
  const doctor = await findDoctorByIdentifier(id);

  if (!canModifyDoctor(doctor, currentUser)) {
    throw new AppError('You are not authorized to update this doctor profile', 403);
  }

  if (!doctor.isActive) {
    throw new AppError('Cannot update a deactivated doctor profile', 400);
  }

  const adminOnlyFields = ['fullName', 'specialization', 'department', 'email', 'licenseNumber'];
  const doctorAllowedFields = [
    'qualification',
    'experience',
    'phone',
    'consultationFee',
    'consultationType',
    'bio',
    'profilePicture',
    'isAvailable',
  ];
  const allowedFields = ['Admin', 'Superintendent'].includes(currentUser.role)
    ? [...adminOnlyFields, ...doctorAllowedFields]
    : doctorAllowedFields;

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      doctor[field] = updates[field];
    }
  }

  await doctor.save();

  publishDoctorEvent('doctor.updated', {
    doctorId: doctor.doctorId,
    userId: doctor.userId,
    fullName: doctor.fullName,
    specialization: doctor.specialization,
  });

  return doctor;
};

const deactivateDoctor = async (id) => {
  const doctor = await findDoctorByIdentifier(id);

  if (!doctor.isActive) {
    throw new AppError('Doctor profile is already deactivated', 400);
  }

  doctor.isActive = false;
  doctor.isAvailable = false;
  doctor.deactivatedAt = new Date();
  await doctor.save();

  publishDoctorEvent('doctor.deactivated', {
    doctorId: doctor.doctorId,
    userId: doctor.userId,
  });

  return doctor;
};

const configureSchedule = async (id, scheduleData, currentUser, authToken = null) => {
  const doctor = await findDoctorByIdentifier(id);

  if (!canModifyDoctor(doctor, currentUser)) {
    throw new AppError('You are not authorized to update this doctor\'s schedule', 403);
  }

  if (!doctor.isActive) {
    throw new AppError('Cannot configure schedule for a deactivated doctor', 400);
  }

  // Check for existing confirmed/pending appointments before blocking leave dates or slots
  if (
    authToken &&
    ((Array.isArray(scheduleData.unavailableDates) && scheduleData.unavailableDates.length > 0) ||
      (Array.isArray(scheduleData.blockedSlots) && scheduleData.blockedSlots.length > 0))
  ) {
    try {
      const existingApts = await fetchDoctorAppointments(doctor.doctorId, authToken);
      const activeApts = (existingApts || []).filter((a) =>
        ['PENDING', 'CONFIRMED'].includes(a.status)
      );

      for (const entry of scheduleData.unavailableDates || []) {
        const dStr = new Date(entry.date).toISOString().slice(0, 10);
        if (activeApts.some((a) => a.appointmentDate === dStr)) {
          throw new AppError(
            `Cannot mark ${dStr} unavailable: you have active appointments on this date. Cancel or reschedule them first.`,
            409
          );
        }
      }

      for (const slot of scheduleData.blockedSlots || []) {
        if (
          activeApts.some(
            (a) =>
              a.appointmentDate === slot.date &&
              a.startTime < slot.endTime &&
              a.endTime > slot.startTime
          )
        ) {
          throw new AppError(
            `Cannot block ${slot.date} ${slot.startTime}-${slot.endTime}: overlaps with an active appointment.`,
            409
          );
        }
      }
    } catch (err) {
      if (err.statusCode === 409) throw err;
    }
  }

  if (scheduleData.availableDays !== undefined) {
    doctor.availableDays = scheduleData.availableDays;
  }

  if (scheduleData.workingHours !== undefined) {
    const start = scheduleData.workingHours.start || doctor.workingHours.start;
    const end = scheduleData.workingHours.end || doctor.workingHours.end;
    validateWorkingHoursOrder(start, end);
    doctor.workingHours = { start, end };
  }

  if (scheduleData.breakTime !== undefined) {
    doctor.breakTime = scheduleData.breakTime;
  }

  if (scheduleData.maxDailyAppointments !== undefined) {
    doctor.maxDailyAppointments = scheduleData.maxDailyAppointments;
  }

  if (Array.isArray(scheduleData.blockedSlots)) {
    for (const slot of scheduleData.blockedSlots) {
      const exists = doctor.blockedSlots.some(
        (b) => b.date === slot.date && b.startTime === slot.startTime
      );
      if (!exists) doctor.blockedSlots.push(slot);
    }
  }

  if (scheduleData.slotDurationMinutes !== undefined) {
    doctor.slotDurationMinutes = scheduleData.slotDurationMinutes;
  }

  if (scheduleData.isAvailable !== undefined) {
    doctor.isAvailable = scheduleData.isAvailable;
  }

  if (Array.isArray(scheduleData.unavailableDates)) {
    for (const entry of scheduleData.unavailableDates) {
      const normalizedDate = new Date(entry.date).toISOString().slice(0, 10);
      const alreadyExists = doctor.unavailableDates.some(
        (existing) => new Date(existing.date).toISOString().slice(0, 10) === normalizedDate
      );
      if (!alreadyExists) {
        doctor.unavailableDates.push({
          date: new Date(entry.date),
          reason: entry.reason || 'Leave / Unavailable',
        });
      }
    }
  }

  await doctor.save();

  publishDoctorEvent(
    'doctor.schedule_updated',
    {
      doctorId: doctor.doctorId,
      fullName: doctor.fullName,
      availableDays: doctor.availableDays,
      workingHours: doctor.workingHours,
      slotDurationMinutes: doctor.slotDurationMinutes,
      unavailableDates: doctor.unavailableDates,
      isAvailable: doctor.isAvailable,
    },
    'DoctorScheduleUpdated'
  );

  return doctor;
};

const fetchDoctorAppointments = async (doctorId, authToken) => {
  try {
    const response = await axios.get(
      `${config.appointmentServiceUrl}/appointments/doctor/${doctorId}`,
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        timeout: 5000,
      }
    );
    return response.data?.data?.appointments || response.data?.data || response.data;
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

const getDoctorSchedule = async (id, includeAppointments, authToken) => {
  const doctor = await findDoctorByIdentifier(id);

  const schedule = {
    doctorId: doctor.doctorId,
    userId: doctor.userId,
    fullName: doctor.fullName,
    specialization: doctor.specialization,
    department: doctor.department,
    isAvailable: doctor.isAvailable,
    availableDays: doctor.availableDays,
    workingHours: doctor.workingHours,
    breakTime: doctor.breakTime,
    slotDurationMinutes: doctor.slotDurationMinutes,
    unavailableDates: doctor.unavailableDates,
    blockedSlots: doctor.blockedSlots,
    maxDailyAppointments: doctor.maxDailyAppointments,
  };

  if (includeAppointments) {
    schedule.appointments = await fetchDoctorAppointments(doctor.doctorId, authToken);
  }

  return schedule;
};

const getDoctorAppointments = async (id, authToken) => {
  const doctor = await findDoctorByIdentifier(id);
  const appointments = await fetchDoctorAppointments(doctor.doctorId, authToken);
  return {
    doctorId: doctor.doctorId,
    appointments,
  };
};

module.exports = {
  createDoctor,
  initMyDoctorProfile,
  getAllDoctors,
  getMyDoctorProfile,
  getDoctorById,
  getDoctorsBySpecialization,
  updateDoctor,
  deactivateDoctor,
  configureSchedule,
  getDoctorSchedule,
  getDoctorAppointments,
};
