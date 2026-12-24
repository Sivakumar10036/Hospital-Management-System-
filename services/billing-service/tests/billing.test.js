const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_12345';

const { Bill, PAYMENT_STATUSES, PAYMENT_METHODS } = require('../src/models/Bill');
const { calculateTotal } = require('../src/services/billingService');
const { handleAppointmentEvent } = require('../src/events/billingConsumer');
const ProcessedEvent = require('../src/models/ProcessedEvent');
const paymentProvider = require('../src/providers/paymentProvider');

describe('Billing Service Unit Tests', () => {
  it('generates a BILL-YYYY-XXXXXX billId and enforces required payment statuses', () => {
    const bill = new Bill({
      appointmentId: 'APT-2026-0001',
      patientId: 'PAT-2026-0001',
      patientUserId: 'user-1',
      doctorId: 'DOC-2026-0001',
      consultationFee: 500,
      additionalCharges: [{ description: 'Blood Test', amount: 250 }],
      totalAmount: 750,
    });

    assert.match(bill.billId, /^BILL-\d{4}-[A-F0-9]{6}$/);
    assert.deepEqual(PAYMENT_STATUSES, ['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED']);
    assert.deepEqual(PAYMENT_METHODS, ['CARD', 'UPI', 'CASH', 'NETBANKING']);
  });

  it('calculates consultation fee plus additional charges accurately', () => {
    const result = calculateTotal(600, [
      { description: 'ECG', amount: 300 },
      { description: 'Lab', amount: 150 },
    ]);
    assert.equal(result.additionalChargesTotal, 450);
    assert.equal(result.totalAmount, 1050);
  });

  it('processes payment through secure provider without sensitive card fields', async () => {
    const res = await paymentProvider.processPayment({
      amount: 750,
      currency: 'INR',
      paymentMethod: 'UPI',
      billId: 'BILL-2026-0001',
      idempotencyKey: 'idem-1',
    });

    assert.equal(res.status, 'SUCCESS');
    assert.match(res.transactionId, /^TXN-[A-F0-9]{10}$/);
  });

  it('skips duplicate RabbitMQ events idempotently when eventId is already processed', async () => {
    const originalFindOne = ProcessedEvent.findOne;
    ProcessedEvent.findOne = () => ({ lean: async () => ({ eventId: 'evt-dup-1' }) });

    try {
      const result = await handleAppointmentEvent(
        { eventId: 'evt-dup-1', data: { appointmentId: 'APT-1' } },
        'appointment.booked'
      );
      assert.deepEqual(result, { skipped: true, reason: 'duplicate_event' });
    } finally {
      ProcessedEvent.findOne = originalFindOne;
    }
  });
});
