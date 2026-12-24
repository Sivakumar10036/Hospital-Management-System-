const { getChannel, EXCHANGE_NAME } = require('../config/rabbitmq');

const publishPatientEvent = (routingKey, payload) => {
  const channel = getChannel();
  if (!channel) {
    return;
  }

  try {
    const message = Buffer.from(
      JSON.stringify({
        event: routingKey,
        timestamp: new Date().toISOString(),
        data: payload,
      })
    );
    channel.publish(EXCHANGE_NAME, routingKey, message, { persistent: true });
  } catch (error) {
    console.warn(`[Patient Service] Failed to publish ${routingKey}: ${error.message}`);
  }
};

module.exports = {
  publishPatientEvent,
};
