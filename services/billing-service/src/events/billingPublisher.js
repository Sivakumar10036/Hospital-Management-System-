const crypto = require('crypto');
const { getChannel, EXCHANGE_NAME } = require('../config/rabbitmq');

const publishPaymentCompleted = (bill, payment) => {
  const channel = getChannel();
  if (!channel) {
    return;
  }

  const eventId = crypto.randomUUID();
  const payload = {
    eventId,
    event: 'PaymentCompleted',
    timestamp: new Date().toISOString(),
    data: {
      billId: bill.billId,
      paymentId: payment.paymentId,
      invoiceId: bill.billId,
      appointmentId: bill.appointmentId,
      patientId: bill.patientId,
      patientUserId: bill.patientUserId,
      amount: payment.amount,
      currency: payment.currency,
      paymentMethod: payment.paymentMethod,
      transactionId: payment.transactionId,
      receiptNumber: payment.receipt?.receiptNumber,
      paidAt: payment.receipt?.issuedAt,
    },
  };

  channel.publish(EXCHANGE_NAME, 'payment.completed', Buffer.from(JSON.stringify(payload)), {
    persistent: true,
    messageId: eventId,
  });
};

module.exports = { publishPaymentCompleted };
