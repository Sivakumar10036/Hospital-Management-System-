const amqp = require('amqplib');
const crypto = require('crypto');
const config = require('./env');

let channel = null;
const EXCHANGE_NAME = 'hospital_events';

const connectRabbitMQ = async () => {
  try {
    const connection = await amqp.connect(config.rabbitmqUrl);
    channel = await connection.createChannel();
    await channel.assertExchange(EXCHANGE_NAME, 'topic', { durable: true });
    console.log('[Medical Record Service] RabbitMQ connected');
  } catch (error) {
    console.warn(`[Medical Record Service] RabbitMQ unavailable (${error.message}).`);
  }
};

const publishClinicalEvent = (routingKey, payload, eventType = routingKey) => {
  if (!channel) return;
  try {
    const eventId = crypto.randomUUID();
    channel.publish(
      EXCHANGE_NAME,
      routingKey,
      Buffer.from(
        JSON.stringify({
          eventId,
          event: eventType,
          timestamp: new Date().toISOString(),
          data: payload,
        })
      ),
      { persistent: true, messageId: eventId }
    );
  } catch (error) {
    console.warn(`[Medical Record Service] Failed to publish ${routingKey}: ${error.message}`);
  }
};

module.exports = { connectRabbitMQ, publishClinicalEvent };
