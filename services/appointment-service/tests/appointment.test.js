const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_12345';

const { Appointment, APPOINTMENT_STATUSES } = require('../src/models/Appointment');
const OutboxEvent = require('../src/models/OutboxEvent');
const appointmentService = require('../src/services/appointmentService');
const { validateDoctorAvailability } = appointmentService;

describe('Appointment Service Unit Tests', () => {
  it('defines a partial unique index to prevent double-booking active slots', () => {
    const indexes = Appointment.schema.indexes();
    const slotIndex = indexes.find(
      ([fields]) => fields.doctorId === 1 && fields.appointmentDate === 1 && fields.startTime === 1
    );

    assert.ok(slotIndex, 'Expected compound slot index on Appointment schema');
    assert.equal(slotIndex[1].unique, true);
    assert.deepEqual(slotIndex[1].partialFilterExpression, {
      status: { $in: ['PENDING', 'CONFIRMED', 'COMPLETED'] },
    });
    assert.deepEqual(APPOINTMENT_STATUSES, [
      'PENDING',
      'CONFIRMED',
      'CANCELLED',
      'COMPLETED',
      'REJECTED',
    ]);
  });

  it('validates doctor availability against working hours, days, and leave dates', () => {
    const schedule = {
      isAvailable: true,
      availableDays: ['Monday', 'Wednesday', 'Friday'],
      workingHours: { start: '09:00', end: '17:00' },
      unavailableDates: [{ date: '2099-12-25', reason: 'Holiday' }],
    };

    // Valid Monday in future: 2099-12-21 is a Monday
    assert.doesNotThrow(() => {
      validateDoctorAvailability(schedule, '2099-12-21', '10:00', '10:30');
    });

    // Leave date: 2099-12-25 is Friday, but on leave
    assert.throws(
      () => validateDoctorAvailability(schedule, '2099-12-25', '10:00', '10:30'),
      /unavailable \/ on leave/
    );

    // Outside working hours
    assert.throws(
      () => validateDoctorAvailability(schedule, '2099-12-21', '17:00', '17:30'),
      /working hours/
    );
  });

  it('books appointment and enqueues AppointmentBooked even when Notification Service is unavailable', async () => {
    const axios = require('axios');
    const origGet = axios.get;
    const origFindOne = Appointment.findOne;
    const origAptCreate = Appointment.create;
    const origOutboxCreate = OutboxEvent.create;

    let enqueuedEvent = null;

    axios.get = async () => ({
      data: {
        data: {
          schedule: {
            doctorId: 'DOC-2026-TEST01',
            isAvailable: true,
            availableDays: ['Monday'],
            workingHours: { start: '09:00', end: '17:00' },
            unavailableDates: [],
          },
        },
      },
    });
    Appointment.findOne = () => ({ lean: async () => null });
    Appointment.create = async (doc) => ({ ...doc, appointmentId: 'APT-2026-TEST01' });
    OutboxEvent.create = async (evt) => {
      enqueuedEvent = { ...evt, status: 'PENDING', save: async () => {} };
      return enqueuedEvent;
    };

    try {
      const apt = await appointmentService.bookAppointment(
        {
          patientId: 'PAT-2026-TEST01',
          doctorId: 'DOC-2026-TEST01',
          appointmentDate: '2099-12-21',
          startTime: '10:00',
          endTime: '10:30',
          reason: 'Checkup',
        },
        { userId: 'user-1', role: 'Patient' },
        'mock-token'
      );

      assert.equal(apt.appointmentId, 'APT-2026-TEST01');
      assert.equal(apt.status, 'PENDING');
      assert.equal(enqueuedEvent.eventType, 'AppointmentBooked');
      assert.equal(enqueuedEvent.routingKey, 'appointment.booked');
    } finally {
      axios.get = origGet;
      Appointment.findOne = origFindOne;
      Appointment.create = origAptCreate;
      OutboxEvent.create = origOutboxCreate;
    }
  });
});
