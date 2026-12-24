const amqp = require('amqplib');
const config = require('./env');

let channel = null;
const EXCHANGE_NAME = 'hospital_events';
const DLX_EXCHANGE = 'hospital_events_dlx';
const BILLING_QUEUE = 'billing_appointment_queue';
const BILLING_DLQ = 'billing_dlq';
const DLQ_ROUTING_KEY = 'billing.dlq';

const connectRabbitMQ = async () => {
  try {
    const connection = await amqp.connect(config.rabbitmqUrl);
    channel = await connection.createChannel();

    await channel.assertExchange(EXCHANGE_NAME, 'topic', { durable: true });
    await channel.assertExchange(DLX_EXCHANGE, 'topic', { durable: true });

    await channel.assertQueue(BILLING_DLQ, { durable: true });
    await channel.bindQueue(BILLING_DLQ, DLX_EXCHANGE, DLQ_ROUTING_KEY);

    await channel.assertQueue(BILLING_QUEUE, {
      durable: true,
      deadLetterExchange: DLX_EXCHANGE,
      deadLetterRoutingKey: DLQ_ROUTING_KEY,
    });

    await channel.bindQueue(BILLING_QUEUE, EXCHANGE_NAME, 'appointment.booked');
    await channel.bindQueue(BILLING_QUEUE, EXCHANGE_NAME, 'appointment.completed');
    await channel.bindQueue(BILLING_QUEUE, EXCHANGE_NAME, 'appointment.cancelled');

    channel.prefetch(10);

    connection.on('close', () => {
      console.warn('[Billing Service] RabbitMQ connection closed.');
      channel = null;
    });

    console.log('[Billing Service] RabbitMQ connected with durable queues & DLQ');
    return channel;
  } catch (error) {
    console.warn(`[Billing Service] RabbitMQ unavailable (${error.message}).`);
    return null;
  }
};

const getChannel = () => channel;

module.exports = {
  connectRabbitMQ,
  getChannel,
  EXCHANGE_NAME,
  BILLING_QUEUE,
};
