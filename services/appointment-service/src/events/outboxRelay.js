const OutboxEvent = require('../models/OutboxEvent');
const { getChannel, EXCHANGE_NAME } = require('../config/rabbitmq');
const config = require('../config/env');

const MAX_ATTEMPTS = 10;

/**
 * Publishes a single OutboxEvent to RabbitMQ using a confirm channel
 * and marks it PUBLISHED upon broker acknowledgment.
 */
const publishOutboxEvent = async (outboxDoc) => {
  const channel = getChannel();
  if (!channel) {
    return false;
  }

  try {
    const body = Buffer.from(
      JSON.stringify({
        eventId: outboxDoc.eventId,
        event: outboxDoc.eventType,
        timestamp: new Date().toISOString(),
        data: outboxDoc.payload,
      })
    );

    await new Promise((resolve, reject) => {
      channel.publish(
        EXCHANGE_NAME,
        outboxDoc.routingKey,
        body,
        { persistent: true, messageId: outboxDoc.eventId },
        (err) => (err ? reject(err) : resolve())
      );
    });

    outboxDoc.status = 'PUBLISHED';
    outboxDoc.publishedAt = new Date();
    outboxDoc.lastError = null;
    await outboxDoc.save();
    return true;
  } catch (error) {
    outboxDoc.attempts += 1;
    outboxDoc.lastError = error.message;
    if (outboxDoc.attempts >= MAX_ATTEMPTS) {
      outboxDoc.status = 'FAILED';
    }
    await outboxDoc.save();
    return false;
  }
};

/**
 * Persists an event in the Outbox collection and attempts immediate delivery.
 */
const enqueueOutboxEvent = async (eventType, routingKey, payload) => {
  const outboxDoc = await OutboxEvent.create({
    eventType,
    routingKey,
    payload,
  });

  await publishOutboxEvent(outboxDoc);
  return outboxDoc;
};

/**
 * Background relay that retries any PENDING outbox events.
 */
const processPendingOutbox = async () => {
  if (!getChannel()) {
    return;
  }

  const pendingEvents = await OutboxEvent.find({
    status: 'PENDING',
    attempts: { $lt: MAX_ATTEMPTS },
  })
    .sort({ createdAt: 1 })
    .limit(20);

  for (const evt of pendingEvents) {
    await publishOutboxEvent(evt);
  }
};

let relayTimer = null;

const startOutboxRelay = () => {
  if (relayTimer) {
    return;
  }
  relayTimer = setInterval(() => {
    processPendingOutbox().catch((err) => {
      console.error(`[Appointment Service] Outbox relay error: ${err.message}`);
    });
  }, config.outboxPollIntervalMs);
};

module.exports = {
  enqueueOutboxEvent,
  processPendingOutbox,
  startOutboxRelay,
};
