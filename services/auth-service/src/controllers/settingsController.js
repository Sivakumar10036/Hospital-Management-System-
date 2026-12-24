const settingsService = require('../services/settingsService');

const updateProfile = async (req, res, next) => {
  try {
    const user = await settingsService.updateUserProfile(req.user._id, req.body);
    res.status(200).json({ success: true, message: 'Profile updated successfully', data: { user } });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const result = await settingsService.changePassword(req.user._id, req.body);
    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getSettings = async (req, res, next) => {
  try {
    const settings = await settingsService.getSettings(req.user._id);
    res.status(200).json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

const updatePreferences = async (req, res, next) => {
  try {
    const preferences = await settingsService.updatePreferences(req.user._id, req.body);
    res.status(200).json({
      success: true,
      message: 'Preferences saved',
      data: { preferences },
    });
  } catch (error) {
    next(error);
  }
};

const updatePrivacy = async (req, res, next) => {
  try {
    const privacy = await settingsService.updatePrivacy(req.user._id, req.body);
    res.status(200).json({
      success: true,
      message: 'Privacy settings saved',
      data: { privacy },
    });
  } catch (error) {
    next(error);
  }
};

const toggleTwoFactor = async (req, res, next) => {
  try {
    const result = await settingsService.toggleTwoFactor(req.user._id, req.body.enabled);
    res.status(200).json({
      success: true,
      message: `Two-factor authentication ${result.twoFactorEnabled ? 'enabled' : 'disabled'}`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const revokeSession = async (req, res, next) => {
  try {
    const activeSessions = await settingsService.revokeSession(req.user._id, req.params.sessionId);
    res.status(200).json({
      success: true,
      message: 'Session revoked',
      data: { activeSessions },
    });
  } catch (error) {
    next(error);
  }
};

const logoutAllDevices = async (req, res, next) => {
  try {
    await settingsService.logoutAllDevices(req.user._id.toString(), req.token, req.tokenPayload);
    res.status(200).json({
      success: true,
      message: 'Logged out from all devices successfully',
    });
  } catch (error) {
    next(error);
  }
};

const deactivateAccount = async (req, res, next) => {
  try {
    await settingsService.deactivateAccount(req.user._id, req.body.password);
    res.status(200).json({
      success: true,
      message: 'Account deactivated successfully',
    });
  } catch (error) {
    next(error);
  }
};

const deleteAccount = async (req, res, next) => {
  try {
    await settingsService.deleteAccount(req.user._id, req.body.password);
    res.status(200).json({
      success: true,
      message: 'Account permanently deleted',
    });
  } catch (error) {
    next(error);
  }
};

const exportUserData = async (req, res, next) => {
  try {
    const data = await settingsService.exportUserData(req.user._id);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const getSystemSettings = async (_req, res, next) => {
  try {
    const settings = await settingsService.getSystemSettings();
    res.status(200).json({ success: true, data: { settings } });
  } catch (error) {
    next(error);
  }
};

const updateSystemSettings = async (req, res, next) => {
  try {
    const settings = await settingsService.updateSystemSettings(req.body, req.user._id.toString());
    res.status(200).json({
      success: true,
      message: 'System settings updated',
      data: { settings },
    });
  } catch (error) {
    next(error);
  }
};

const submitSupportTicket = async (req, res, next) => {
  try {
    const ticket = await settingsService.createSupportTicket(req.user, req.body);
    res.status(201).json({
      success: true,
      message: `Support request submitted (${ticket.ticketId})`,
      data: { ticket },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  updateProfile,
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
  submitSupportTicket,
};
