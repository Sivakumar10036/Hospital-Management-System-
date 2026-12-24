const amqp = require('amqplib');
const config = require('./env');

let channel = null;
const EXCHANGE_NAME = 'hospital_events';

/**
 * Connects to RabbitMQ and asserts the shared topic exchange.
 * Falls back gracefully if RabbitMQ is not yet available.
 */
const connectRabbitMQ = async () => {
  try {
    const connection = await amqp.connect(config.rabbitmqUrl);
    channel = await connection.createChannel();
    await channel.assertExchange(EXCHANGE_NAME, 'topic', { durable: true });

    connection.on('close', () => {
      console.warn('[Auth Service] RabbitMQ connection closed.');
      channel = null;
    });

    console.log('[Auth Service] RabbitMQ connected');
  } catch (error) {
    console.warn(`[Auth Service] RabbitMQ unavailable (${error.message}). Running without event publishing.`);
  }
};

const getChannel = () => channel;

module.exports = {
  connectRabbitMQ,
  getChannel,
  EXCHANGE_NAME,
};
