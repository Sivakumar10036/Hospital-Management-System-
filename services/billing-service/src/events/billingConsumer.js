const config = require('../config/env');
const { getChannel, BILLING_QUEUE } = require('../config/rabbitmq');
const { Bill } = require('../models/Bill');
const ProcessedEvent = require('../models/ProcessedEvent');

/**
 * Idempotently processes appointment events to generate or refund/update bills.
 */
const handleAppointmentEvent = async (messagePayload, routingKey) => {
  const eventId = messagePayload.eventId;
  const eventType = messagePayload.event || routingKey;
  const data = messagePayload.data || {};

  if (eventId) {
    const existingEvent = await ProcessedEvent.findOne({ eventId }).lean();
    if (existingEvent) {
      return { skipped: true, reason: 'duplicate_event' };
    }
  }

  if (routingKey === 'appointment.booked' || routingKey === 'appointment.completed') {
    const consultationFee = Number(data.consultationFee ?? config.defaultConsultationFee);
    await Bill.updateOne(
      { appointmentId: data.appointmentId },
      {
        $setOnInsert: {
          appointmentId: data.appointmentId,
          patientId: data.patientId,
          patientUserId: data.patientUserId,
          doctorId: data.doctorId,
          consultationFee,
          additionalCharges: [],
          totalAmount: consultationFee,
          paymentStatus: 'PENDING',
        },
      },
      { upsert: true }
    );
  } else if (routingKey === 'appointment.cancelled') {
    const bill = await Bill.findOne({ appointmentId: data.appointmentId });
    if (bill && bill.paymentStatus === 'SUCCESS') {
      bill.paymentStatus = 'REFUNDED';
      await bill.save();
    } else if (bill && bill.paymentStatus === 'PENDING') {
      bill.paymentStatus = 'FAILED';
      await bill.save();
    }
  }

  if (eventId) {
    await ProcessedEvent.create({ eventId, eventType });
  }

  return { skipped: false };
};

/**
 * Starts consuming appointment events with manual ACK, retry counter, and DLQ routing.
 */
const startBillingConsumer = async () => {
  const channel = getChannel();
  if (!channel) {
    return;
  }

  await channel.consume(
    BILLING_QUEUE,
    async (msg) => {
      if (!msg) return;

      try {
        const content = JSON.parse(msg.content.toString());
        await handleAppointmentEvent(content, msg.fields.routingKey);
        channel.ack(msg);
      } catch (error) {
        const headers = msg.properties.headers || {};
        const retryCount = Number(headers['x-retry-count'] || 0);

        if (retryCount < config.maxEventRetries) {
          console.warn(
            `[Billing Consumer] Processing failed (${error.message}). Retrying (${retryCount + 1}/${config.maxEventRetries})...`
          );
          channel.ack(msg);
          channel.sendToQueue(BILLING_QUEUE, msg.content, {
            persistent: true,
            headers: { ...headers, 'x-retry-count': retryCount + 1 },
          });
        } else {
          console.error(
            `[Billing Consumer] Max retries (${config.maxEventRetries}) exceeded. Routing to DLQ: ${error.message}`
          );
          channel.nack(msg, false, false);
        }
      }
    },
    { noAck: false }
  );

  console.log(`[Billing Service] Listening on ${BILLING_QUEUE}`);
};

module.exports = {
  startBillingConsumer,
  handleAppointmentEvent,
};
