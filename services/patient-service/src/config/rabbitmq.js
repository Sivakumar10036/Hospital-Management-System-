const amqp = require('amqplib');
const config = require('./env');

let channel = null;
const EXCHANGE_NAME = 'hospital_events';

const connectRabbitMQ = async () => {
  try {
    const connection = await amqp.connect(config.rabbitmqUrl);
    channel = await connection.createChannel();
    await channel.assertExchange(EXCHANGE_NAME, 'topic', { durable: true });

    connection.on('close', () => {
      console.warn('[Patient Service] RabbitMQ connection closed.');
      channel = null;
    });

    console.log('[Patient Service] RabbitMQ connected');
  } catch (error) {
    console.warn(`[Patient Service] RabbitMQ unavailable (${error.message}). Running without event publishing.`);
  }
};

const getChannel = () => channel;

module.exports = {
  connectRabbitMQ,
  getChannel,
  EXCHANGE_NAME,
};
