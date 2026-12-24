const amqp = require('amqplib');
const config = require('./env');

let channel = null;
const EXCHANGE_NAME = 'hospital_events';
const DLX_EXCHANGE = 'hospital_events_dlx';
const NOTIFICATION_QUEUE = 'notification_events_queue';
const NOTIFICATION_DLQ = 'notification_dlq';
const DLQ_ROUTING_KEY = 'notification.dlq';

const connectRabbitMQ = async () => {
  try {
    const connection = await amqp.connect(config.rabbitmqUrl);
    channel = await connection.createChannel();

    await channel.assertExchange(EXCHANGE_NAME, 'topic', { durable: true });
    await channel.assertExchange(DLX_EXCHANGE, 'topic', { durable: true });

    await channel.assertQueue(NOTIFICATION_DLQ, { durable: true });
    await channel.bindQueue(NOTIFICATION_DLQ, DLX_EXCHANGE, DLQ_ROUTING_KEY);

    await channel.assertQueue(NOTIFICATION_QUEUE, {
      durable: true,
      deadLetterExchange: DLX_EXCHANGE,
      deadLetterRoutingKey: DLQ_ROUTING_KEY,
    });

    await channel.bindQueue(NOTIFICATION_QUEUE, EXCHANGE_NAME, 'appointment.booked');
    await channel.bindQueue(NOTIFICATION_QUEUE, EXCHANGE_NAME, 'appointment.confirmed');
    await channel.bindQueue(NOTIFICATION_QUEUE, EXCHANGE_NAME, 'appointment.rejected');
    await channel.bindQueue(NOTIFICATION_QUEUE, EXCHANGE_NAME, 'appointment.rescheduled');
    await channel.bindQueue(NOTIFICATION_QUEUE, EXCHANGE_NAME, 'prescription.created');
    await channel.bindQueue(NOTIFICATION_QUEUE, EXCHANGE_NAME, 'lab_report.ready');
    await channel.bindQueue(NOTIFICATION_QUEUE, EXCHANGE_NAME, 'appointment.cancelled');
    await channel.bindQueue(NOTIFICATION_QUEUE, EXCHANGE_NAME, 'appointment.completed');
    await channel.bindQueue(NOTIFICATION_QUEUE, EXCHANGE_NAME, 'appointment.reminder');
    await channel.bindQueue(NOTIFICATION_QUEUE, EXCHANGE_NAME, 'payment.completed');
    await channel.bindQueue(NOTIFICATION_QUEUE, EXCHANGE_NAME, 'doctor.schedule_updated');
    await channel.bindQueue(NOTIFICATION_QUEUE, EXCHANGE_NAME, 'auth.otp_requested');

    channel.prefetch(10);

    connection.on('close', () => {
      console.warn('[Notification Service] RabbitMQ connection closed.');
      channel = null;
    });

    console.log('[Notification Service] RabbitMQ connected with durable queues & DLQ');
    return channel;
  } catch (error) {
    console.warn(`[Notification Service] RabbitMQ unavailable (${error.message}).`);
    return null;
  }
};

const getChannel = () => channel;

module.exports = {
  connectRabbitMQ,
  getChannel,
  EXCHANGE_NAME,
  NOTIFICATION_QUEUE,
};
