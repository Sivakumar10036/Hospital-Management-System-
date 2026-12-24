const amqp = require('amqplib');
const config = require('./env');

let channel = null;
const EXCHANGE_NAME = 'hospital_events';

const connectRabbitMQ = async () => {
  try {
    const connection = await amqp.connect(config.rabbitmqUrl);
    channel = await connection.createConfirmChannel();
    await channel.assertExchange(EXCHANGE_NAME, 'topic', { durable: true });

    connection.on('close', () => {
      console.warn('[Appointment Service] RabbitMQ connection closed.');
      channel = null;
    });

    console.log('[Appointment Service] RabbitMQ connected');
  } catch (error) {
    console.warn(`[Appointment Service] RabbitMQ unavailable (${error.message}). Outbox will retry.`);
  }
};

const getChannel = () => channel;

module.exports = {
  connectRabbitMQ,
  getChannel,
  EXCHANGE_NAME,
};
