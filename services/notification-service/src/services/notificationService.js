const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const NotificationPreference = require('../models/NotificationPreference');
const emailProvider = require('../providers/emailProvider');
const { AppError } = require('../middlewares/errorHandler');

const getPreferences = async (userId) => {
  let prefs = await NotificationPreference.findOne({ userId });
  if (!prefs) {
    prefs = await NotificationPreference.create({ userId });
  }
  return prefs;
};

const updatePreferences = async (userId, updates) => {
  const allowed = [
    'emailNotifications',
    'smsNotifications',
    'appointmentReminders',
    'appointmentConfirmations',
    'prescriptionNotifications',
    'paymentNotifications',
  ];
  const patch = {};
  for (const key of allowed) {
    if (typeof updates[key] === 'boolean') {
      patch[key] = updates[key];
    }
  }

  return NotificationPreference.findOneAndUpdate(
    { userId },
    { $set: patch },
    { new: true, upsert: true, runValidators: true }
  );
};

/**
 * Persists a notification record and dispatches an email if recipientEmail is provided.
 */
const dispatchNotification = async ({
  recipientUserId,
  recipientRole = 'Patient',
  recipientEmail = null,
  eventType,
  title,
  message,
  metadata = {},
}) => {
  const notification = await Notification.create({
    recipientUserId,
    recipientRole,
    recipientEmail,
    eventType,
    title,
    message,
    channel: recipientEmail ? 'EMAIL' : 'IN_APP',
    deliveryStatus: 'PENDING',
    metadata,
  });

  const prefs = await NotificationPreference.findOne({ userId: recipientUserId }).lean();
  const emailAllowed = prefs ? prefs.emailNotifications : true;

  if (recipientEmail && emailAllowed) {
    try {
      await emailProvider.sendEmail({
        to: recipientEmail,
        subject: title,
        text: message,
      });
      notification.deliveryStatus = 'SENT';
      notification.sentAt = new Date();
    } catch (error) {
      notification.deliveryStatus = 'FAILED';
      notification.errorMessage = error.message;
    }
  } else {
    notification.deliveryStatus = 'SENT';
    notification.sentAt = new Date();
  }

  await notification.save();
  return notification;
};

const getNotificationsForUser = async (targetUserId, currentUser) => {
  if (!['Admin', 'Superintendent'].includes(currentUser.role) && targetUserId !== currentUser.userId) {
    throw new AppError('You are not authorized to view another user\'s notification history', 403);
  }

  return Notification.find({ recipientUserId: targetUserId }).sort({ createdAt: -1 });
};

const getNotificationById = async (id, currentUser) => {
  const query = mongoose.Types.ObjectId.isValid(id)
    ? { $or: [{ _id: id }, { notificationId: id }] }
    : { notificationId: id };

  const notification = await Notification.findOne(query);
  if (!notification) {
    throw new AppError('Notification not found', 404);
  }

  if (
    !['Admin', 'Superintendent'].includes(currentUser.role) &&
    notification.recipientUserId !== currentUser.userId
  ) {
    throw new AppError('You are not authorized to view this notification', 403);
  }

  return notification;
};

const markNotificationAsRead = async (id, currentUser) => {
  const notification = await getNotificationById(id, currentUser);
  notification.isRead = true;
  await notification.save();
  return notification;
};

const sendAppointmentReminder = async ({
  recipientUserId,
  recipientEmail,
  appointmentId,
  doctorId,
  appointmentDate,
  startTime,
}) => {
  return dispatchNotification({
    recipientUserId,
    recipientRole: 'Patient',
    recipientEmail,
    eventType: 'AppointmentReminder',
    title: 'Upcoming Appointment Reminder',
    message: `Reminder: You have an upcoming appointment (${appointmentId}) with doctor ${doctorId} on ${appointmentDate} at ${startTime}.`,
    metadata: { appointmentId, doctorId, appointmentDate, startTime },
  });
};

const markAllAsRead = async (userId) => {
  await Notification.updateMany({ recipientUserId: userId, isRead: false }, { $set: { isRead: true } });
};

const deleteNotification = async (id, currentUser) => {
  const notification = await getNotificationById(id, currentUser);
  await Notification.deleteOne({ _id: notification._id });
};

module.exports = {
  getPreferences,
  updatePreferences,
  dispatchNotification,
  getNotificationsForUser,
  getNotificationById,
  markNotificationAsRead,
  markAllAsRead,
  deleteNotification,
  sendAppointmentReminder,
};
