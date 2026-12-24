const crypto = require('crypto');
const { getChannel, EXCHANGE_NAME } = require('../config/rabbitmq');

const publishDoctorEvent = (routingKey, payload, eventType = routingKey) => {
  const channel = getChannel();
  if (!channel) {
    return;
  }

  try {
    const eventId = crypto.randomUUID();
    const message = Buffer.from(
      JSON.stringify({
        eventId,
        event: eventType,
        timestamp: new Date().toISOString(),
        data: payload,
      })
    );
    channel.publish(EXCHANGE_NAME, routingKey, message, {
      persistent: true,
      messageId: eventId,
    });
  } catch (error) {
    console.warn(`[Doctor Service] Failed to publish ${routingKey}: ${error.message}`);
  }
};

module.exports = {
  publishDoctorEvent,
};
