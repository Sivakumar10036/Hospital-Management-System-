const config = require('../config/env');
const { getChannel, NOTIFICATION_QUEUE } = require('../config/rabbitmq');
const ProcessedEvent = require('../models/ProcessedEvent');
const notificationService = require('../services/notificationService');
const emailProvider = require('../providers/emailProvider');

const buildNotificationsForEvent = (routingKey, data) => {
  const list = [];

  switch (routingKey) {
    case 'appointment.booked':
      if (data.patientUserId) {
        list.push({
          recipientUserId: data.patientUserId,
          recipientRole: 'Patient',
          recipientEmail: data.patientEmail || null,
          eventType: 'AppointmentBooked',
          title: 'Appointment Confirmed',
          message: `Your appointment (${data.appointmentId}) with doctor ${data.doctorId} is confirmed for ${data.appointmentDate} at ${data.startTime}.`,
          metadata: data,
        });
      }
      if (data.doctorUserId || data.doctorId) {
        list.push({
          recipientUserId: data.doctorUserId || data.doctorId,
          recipientRole: 'Doctor',
          recipientEmail: data.doctorEmail || null,
          eventType: 'AppointmentBooked',
          title: 'New Appointment Scheduled',
          message: `New appointment (${data.appointmentId}) booked by patient ${data.patientId} on ${data.appointmentDate} at ${data.startTime}.`,
          metadata: data,
        });
      }
      break;

    case 'appointment.confirmed':
      if (data.patientUserId) {
        list.push({
          recipientUserId: data.patientUserId,
          recipientRole: 'Patient',
          eventType: 'AppointmentConfirmed',
          title: 'Appointment Accepted by Doctor',
          message: `Your appointment (${data.appointmentId}) on ${data.appointmentDate} at ${data.startTime} has been confirmed.`,
          metadata: data,
        });
      }
      break;

    case 'appointment.rejected':
      if (data.patientUserId) {
        list.push({
          recipientUserId: data.patientUserId,
          recipientRole: 'Patient',
          eventType: 'AppointmentRejected',
          title: 'Appointment Request Declined',
          message: `Your appointment (${data.appointmentId}) on ${data.appointmentDate} was declined. Reason: ${data.cancellationReason || 'Doctor unavailable'}.`,
          metadata: data,
        });
      }
      break;

    case 'prescription.created':
      if (data.patientUserId) {
        list.push({
          recipientUserId: data.patientUserId,
          recipientRole: 'Patient',
          eventType: 'PrescriptionCreated',
          title: 'New Prescription Issued',
          message: `${data.doctorName || data.doctorId} has issued a new prescription (${data.recordId}).`,
          metadata: data,
        });
      }
      break;

    case 'lab_report.ready':
      if (data.patientUserId) {
        list.push({
          recipientUserId: data.patientUserId,
          recipientRole: 'Patient',
          eventType: 'LabReportReady',
          title: 'Lab Report Available',
          message: `Your lab report for ${data.testName} (${data.reportId}) is now ready.`,
          metadata: data,
        });
      }
      break;

    case 'appointment.rescheduled':
      if (data.patientUserId) {
        list.push({
          recipientUserId: data.patientUserId,
          recipientRole: 'Patient',
          recipientEmail: data.patientEmail || null,
          eventType: 'AppointmentRescheduled',
          title: 'Appointment Rescheduled',
          message: `Your appointment (${data.appointmentId}) has been rescheduled to ${data.appointmentDate} at ${data.startTime}.`,
          metadata: data,
        });
      }
      break;

    case 'appointment.cancelled':
      if (data.patientUserId) {
        list.push({
          recipientUserId: data.patientUserId,
          recipientRole: 'Patient',
          recipientEmail: data.patientEmail || null,
          eventType: 'AppointmentCancelled',
          title: 'Appointment Cancelled',
          message: `Your appointment (${data.appointmentId}) on ${data.appointmentDate} has been cancelled. Reason: ${data.cancellationReason || 'N/A'}.`,
          metadata: data,
        });
      }
      break;

    case 'appointment.completed':
      if (data.patientUserId) {
        list.push({
          recipientUserId: data.patientUserId,
          recipientRole: 'Patient',
          recipientEmail: data.patientEmail || null,
          eventType: 'AppointmentCompleted',
          title: 'Appointment Completed',
          message: `Your appointment (${data.appointmentId}) on ${data.appointmentDate} has been completed.`,
          metadata: data,
        });
      }
      break;

    case 'appointment.reminder':
      if (data.patientUserId) {
        list.push({
          recipientUserId: data.patientUserId,
          recipientRole: 'Patient',
          recipientEmail: data.patientEmail || null,
          eventType: 'AppointmentReminder',
          title: 'Upcoming Appointment Reminder',
          message: `Reminder: Your appointment (${data.appointmentId}) with doctor ${data.doctorId} is scheduled for ${data.appointmentDate} at ${data.startTime}.`,
          metadata: data,
        });
      }
      break;

    case 'payment.completed':
      if (data.patientUserId) {
        list.push({
          recipientUserId: data.patientUserId,
          recipientRole: 'Patient',
          recipientEmail: data.patientEmail || null,
          eventType: 'PaymentCompleted',
          title: 'Payment Confirmation & Receipt',
          message: `Payment of ${data.currency || 'INR'} ${data.amount} for bill ${data.billId || data.invoiceId} (Transaction: ${data.transactionId}) was successful.`,
          metadata: data,
        });
      }
      break;

    case 'doctor.schedule_updated':
      if (Array.isArray(data.affectedPatients) && data.affectedPatients.length > 0) {
        for (const patient of data.affectedPatients) {
          list.push({
            recipientUserId: patient.userId,
            recipientRole: 'Patient',
            recipientEmail: patient.email || null,
            eventType: 'DoctorScheduleUpdated',
            title: 'Doctor Schedule Updated',
            message: `Dr. ${data.fullName || data.doctorId} has updated their availability schedule.`,
            metadata: data,
          });
        }
      } else if (data.doctorId) {
        list.push({
          recipientUserId: data.doctorUserId || data.doctorId,
          recipientRole: 'Doctor',
          recipientEmail: data.doctorEmail || null,
          eventType: 'DoctorScheduleUpdated',
          title: 'Schedule Update Recorded',
          message: `Schedule for Dr. ${data.fullName || data.doctorId} has been updated.`,
          metadata: data,
        });
      }
      break;

    default:
      break;
  }

  return list;
};

/**
 * Idempotently handles incoming RabbitMQ events.
 */
const handleNotificationEvent = async (messagePayload, routingKey) => {
  const eventId = messagePayload.eventId;
  const data = messagePayload.data || {};

  if (eventId) {
    const alreadyProcessed = await ProcessedEvent.findOne({ eventId }).lean();
    if (alreadyProcessed) {
      return { skipped: true, reason: 'duplicate_event' };
    }
  }

  if (routingKey === 'auth.otp_requested') {
    await emailProvider.sendEmail({
      to: data.email,
      subject: 'Your MedCore HMS Login Verification Code (OTP)',
      text: `Hello ${data.name || 'User'},\n\nYour 6-digit login verification code is: ${data.otp}\nThis code expires in ${data.expiresInMinutes || 10} minutes.\n\nIf you did not request this login, please ignore this email.`,
    });
    if (eventId) {
      await ProcessedEvent.create({
        eventId,
        eventType: messagePayload.event || routingKey,
      });
    }
    return { skipped: false, dispatchedCount: 1 };
  }

  const notifications = buildNotificationsForEvent(routingKey, data);
  for (const item of notifications) {
    await notificationService.dispatchNotification(item);
  }

  if (eventId) {
    await ProcessedEvent.create({
      eventId,
      eventType: messagePayload.event || routingKey,
    });
  }

  return { skipped: false, dispatchedCount: notifications.length };
};

const startNotificationConsumer = async () => {
  const channel = getChannel();
  if (!channel) {
    return;
  }

  await channel.consume(
    NOTIFICATION_QUEUE,
    async (msg) => {
      if (!msg) return;

      try {
        const content = JSON.parse(msg.content.toString());
        await handleNotificationEvent(content, msg.fields.routingKey);
        channel.ack(msg);
      } catch (error) {
        const headers = msg.properties.headers || {};
        const retryCount = Number(headers['x-retry-count'] || 0);

        if (retryCount < config.maxEventRetries) {
          console.warn(
            `[Notification Consumer] Failed (${error.message}). Retrying (${retryCount + 1}/${config.maxEventRetries})...`
          );
          channel.ack(msg);
          channel.sendToQueue(NOTIFICATION_QUEUE, msg.content, {
            persistent: true,
            headers: { ...headers, 'x-retry-count': retryCount + 1 },
          });
        } else {
          console.error(
            `[Notification Consumer] Max retries (${config.maxEventRetries}) exceeded. Routing to DLQ: ${error.message}`
          );
          channel.nack(msg, false, false);
        }
      }
    },
    { noAck: false }
  );

  console.log(`[Notification Service] Listening on ${NOTIFICATION_QUEUE}`);
};

module.exports = {
  startNotificationConsumer,
  handleNotificationEvent,
  buildNotificationsForEvent,
};
