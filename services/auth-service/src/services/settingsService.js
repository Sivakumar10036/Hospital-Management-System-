const { User } = require('../models/User');
const SystemSetting = require('../models/SystemSetting');
const SupportTicket = require('../models/SupportTicket');
const TokenBlacklist = require('../models/TokenBlacklist');
const { AppError } = require('../middlewares/errorHandler');
const { signAccessToken } = require('./authService');

const updateUserProfile = async (userId, updates) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);

  if (updates.email && updates.email !== user.email) {
    const exists = await User.findOne({ email: updates.email, _id: { $ne: userId } }).lean();
    if (exists) throw new AppError('This email address is already in use', 409);
    user.email = updates.email;
  }

  if (updates.name !== undefined) user.name = updates.name;
  if (updates.phone !== undefined) user.phone = updates.phone;
  if (updates.profilePicture !== undefined) user.profilePicture = updates.profilePicture;

  if (updates.personalInfo) {
    user.personalInfo = {
      ...(user.personalInfo?.toObject ? user.personalInfo.toObject() : user.personalInfo || {}),
      ...updates.personalInfo,
    };
  }

  await user.save();
  return user;
};

const changePassword = async (userId, { currentPassword, newPassword }) => {
  if (currentPassword === newPassword) {
    throw new AppError('New password must be different from your current password', 400);
  }

  const user = await User.findById(userId).select('+password');
  if (!user) throw new AppError('User not found', 404);

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Current password is incorrect', 401);
  }

  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  const sessionId = user.activeSessions?.[0]?.sessionId || null;
  const freshToken = signAccessToken(user, sessionId);

  return { token: freshToken };
};

const getSettings = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);

  return {
    preferences: user.preferences,
    privacy: user.privacy,
    twoFactorEnabled: user.twoFactorEnabled,
    loginHistory: user.loginHistory || [],
    activeSessions: user.activeSessions || [],
  };
};

const updatePreferences = async (userId, prefs) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);

  user.preferences = {
    ...(user.preferences?.toObject ? user.preferences.toObject() : user.preferences || {}),
    ...prefs,
  };
  await user.save();
  return user.preferences;
};

const updatePrivacy = async (userId, privacyUpdates) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);

  user.privacy = {
    ...(user.privacy?.toObject ? user.privacy.toObject() : user.privacy || {}),
    ...privacyUpdates,
  };
  await user.save();
  return user.privacy;
};

const toggleTwoFactor = async (userId, enabled) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);

  user.twoFactorEnabled = Boolean(enabled);
  await user.save();
  return { twoFactorEnabled: user.twoFactorEnabled };
};

const revokeSession = async (userId, sessionId) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $pull: { activeSessions: { sessionId } } },
    { new: true }
  );
  if (!user) throw new AppError('User not found', 404);
  return user.activeSessions;
};

const logoutAllDevices = async (userId, currentToken, tokenPayload) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);

  user.tokenVersion = (user.tokenVersion || 0) + 1;
  user.activeSessions = [];
  await user.save();

  if (currentToken) {
    const expiresAt = tokenPayload?.exp
      ? new Date(tokenPayload.exp * 1000)
      : new Date(Date.now() + 24 * 60 * 60 * 1000);
    await TokenBlacklist.updateOne(
      { token: currentToken },
      { $setOnInsert: { token: currentToken, userId, expiresAt } },
      { upsert: true }
    );
  }
};

const deactivateAccount = async (userId, password) => {
  const user = await User.findById(userId).select('+password');
  if (!user) throw new AppError('User not found', 404);

  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw new AppError('Password confirmation failed', 401);

  user.isActive = false;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  user.activeSessions = [];
  await user.save();
};

const deleteAccount = async (userId, password) => {
  const user = await User.findById(userId).select('+password');
  if (!user) throw new AppError('User not found', 404);

  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw new AppError('Password confirmation failed', 401);

  await User.deleteOne({ _id: userId });
};

const exportUserData = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);
  return {
    exportedAt: new Date().toISOString(),
    account: user.toJSON(),
  };
};

const getSystemSettings = async () => {
  let settings = await SystemSetting.findOne({ key: 'global' });
  if (!settings) {
    settings = await SystemSetting.create({ key: 'global' });
  }
  return settings;
};

const updateSystemSettings = async (updates, adminUserId) => {
  const allowed = ['hospitalName', 'maintenanceMode', 'defaultAppointmentSlotMinutes', 'requireSuperintendentForDoctor'];
  const patch = { updatedBy: adminUserId };
  for (const field of allowed) {
    if (updates[field] !== undefined) patch[field] = updates[field];
  }

  return SystemSetting.findOneAndUpdate(
    { key: 'global' },
    { $set: patch },
    { new: true, upsert: true, runValidators: true }
  );
};

const createSupportTicket = async (user, payload) => {
  return SupportTicket.create({
    userId: user._id.toString(),
    userRole: user.role,
    category: payload.category || 'SUPPORT',
    subject: payload.subject,
    description: payload.description,
  });
};

module.exports = {
  updateUserProfile,
  changePassword,
  getSettings,
  updatePreferences,
  updatePrivacy,
  toggleTwoFactor,
  revokeSession,
  logoutAllDevices,
  deactivateAccount,
  deleteAccount,
  exportUserData,
  getSystemSettings,
  updateSystemSettings,
  createSupportTicket,
};
