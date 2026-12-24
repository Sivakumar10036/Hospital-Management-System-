const { getChannel, EXCHANGE_NAME } = require('../config/rabbitmq');

/**
 * Publishes an event to the hospital_events RabbitMQ topic exchange.
 * @param {string} routingKey
 * @param {object} payload
 */
const publishAuthEvent = (routingKey, payload) => {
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
    console.warn(`[Auth Service] Failed to publish ${routingKey}: ${error.message}`);
  }
};

module.exports = {
  publishAuthEvent,
};
