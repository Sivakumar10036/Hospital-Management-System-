const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_12345';
process.env.EMAIL_PROVIDER = 'mock';

const {
  buildNotificationsForEvent,
  handleNotificationEvent,
} = require('../src/events/notificationConsumer');
const ProcessedEvent = require('../src/models/ProcessedEvent');
const emailProvider = require('../src/providers/emailProvider');

describe('Notification Service Unit Tests', () => {
  it('builds notifications for patient and doctor on appointment.booked', () => {
    const items = buildNotificationsForEvent('appointment.booked', {
      appointmentId: 'APT-101',
      patientId: 'PAT-1',
      patientUserId: 'user-p1',
      patientEmail: 'patient@hospital.com',
      doctorId: 'DOC-1',
      doctorUserId: 'user-d1',
      doctorEmail: 'doctor@hospital.com',
      appointmentDate: '2027-01-11',
      startTime: '10:00',
    });

    assert.equal(items.length, 2);
    assert.equal(items[0].recipientRole, 'Patient');
    assert.equal(items[1].recipientRole, 'Doctor');
  });

  it('builds notifications for payment.completed and doctor.schedule_updated', () => {
    const payment = buildNotificationsForEvent('payment.completed', {
      patientUserId: 'user-p1',
      billId: 'BILL-101',
      amount: 800,
      currency: 'INR',
      transactionId: 'TXN-ABC',
    });
    assert.equal(payment[0].eventType, 'PaymentCompleted');

    const schedule = buildNotificationsForEvent('doctor.schedule_updated', {
      doctorId: 'DOC-1',
      fullName: 'Dr. Priya',
      affectedPatients: [{ userId: 'user-p1', email: 'p1@hospital.com' }],
    });
    assert.equal(schedule[0].eventType, 'DoctorScheduleUpdated');
    assert.equal(schedule[0].recipientRole, 'Patient');
  });

  it('sends email via configurable provider in mock mode', async () => {
    const res = await emailProvider.sendEmail({
      to: 'patient@hospital.com',
      subject: 'Test Subject',
      text: 'Test body',
    });
    assert.equal(res.delivered, true);
    assert.equal(res.provider, 'mock');
  });

  it('skips duplicate events idempotently when eventId is already processed', async () => {
    const originalFindOne = ProcessedEvent.findOne;
    ProcessedEvent.findOne = () => ({ lean: async () => ({ eventId: 'evt-dup-2' }) });

    try {
      const result = await handleNotificationEvent(
        { eventId: 'evt-dup-2', data: { patientUserId: 'u1' } },
        'appointment.booked'
      );
      assert.deepEqual(result, { skipped: true, reason: 'duplicate_event' });
    } finally {
      ProcessedEvent.findOne = originalFindOne;
    }
  });
});
