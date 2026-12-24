const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { User } = require('../models/User');
const TokenBlacklist = require('../models/TokenBlacklist');
const { AppError } = require('../middlewares/errorHandler');
const { publishAuthEvent } = require('../events/authPublisher');

const signAccessToken = (user, sessionId = null) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
      approvedDepartments: user.approvedDepartments || [],
      tokenVersion: user.tokenVersion || 0,
      ...(sessionId ? { sid: sessionId } : {}),
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );

const signTempTwoFactorToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      purpose: '2fa_otp',
    },
    config.jwtSecret,
    { expiresIn: '10m' }
  );

const issueAndSendEmailOtp = async (user) => {
  const otp = crypto.randomInt(100000, 1000000).toString();
  const salt = await bcrypt.genSalt(10);
  user.twoFactorOtpHash = await bcrypt.hash(otp, salt);
  user.twoFactorOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
  user.twoFactorOtpAttempts = 0;
  await user.save();

  publishAuthEvent('auth.otp_requested', {
    userId: user._id.toString(),
    name: user.name,
    email: user.email,
    otp,
    expiresInMinutes: 10,
  });

  if (config.nodeEnv !== 'production') {
    console.log(`[Auth Service] 2FA OTP generated for ${user.email}: ${otp}`);
  }
};

/**
 * Registers a new user:
 * - Patient: approved immediately, returns JWT.
 * - Doctor / Superintendent: requires Admin approval for requestedDepartments; returns requiresApproval: true.
 * - Admin: allowed only when bootstrapping the first Admin or when created by an existing Admin.
 */
const registerUser = async ({ name, email, password, role, requestedDepartments = [] }, creatorUser = null) => {
  const targetRole = role || 'Patient';

  const existingUser = await User.findOne({ email }).lean();
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409);
  }

  if (targetRole === 'Admin') {
    const adminCount = await User.countDocuments({ role: 'Admin' });
    if (adminCount > 0 && creatorUser?.role !== 'Admin') {
      throw new AppError('Only an existing Admin can create another Admin account', 403);
    }
  }

  const requiresApproval = ['Doctor', 'Superintendent'].includes(targetRole) && creatorUser?.role !== 'Admin';

  if (requiresApproval && (!Array.isArray(requestedDepartments) || requestedDepartments.length === 0)) {
    throw new AppError('Please specify at least one department to request access', 400);
  }

  const user = await User.create({
    name,
    email,
    password,
    role: targetRole,
    approvalStatus: requiresApproval ? 'PENDING' : 'APPROVED',
    isActive: !requiresApproval,
    requestedDepartments: Array.isArray(requestedDepartments) ? requestedDepartments : [],
    approvedDepartments: requiresApproval
      ? []
      : Array.isArray(requestedDepartments)
        ? requestedDepartments
        : [],
  });

  const token = requiresApproval ? null : signAccessToken(user);

  publishAuthEvent('user.registered', {
    userId: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    approvalStatus: user.approvalStatus,
    requestedDepartments: user.requestedDepartments,
  });

  return { user, token, requiresApproval };
};

const loginUser = async ({ email, password }, meta = {}) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    user.loginHistory = [
      { ipAddress: meta.ip || 'unknown', userAgent: meta.userAgent || 'unknown', status: 'FAILED' },
      ...(user.loginHistory || []),
    ].slice(0, 15);
    await user.save();
    throw new AppError('Invalid email or password', 401);
  }

  if (user.approvalStatus === 'PENDING') {
    const approverText =
      user.role === 'Doctor'
        ? 'Superintendent (or Admin)'
        : 'Admin';
    throw new AppError(
      `Your account is waiting for ${approverText} approval for department access.`,
      403
    );
  }

  if (user.approvalStatus === 'REJECTED') {
    throw new AppError(
      `Your registration request was rejected${user.rejectionReason ? `: ${user.rejectionReason}` : '.'}`,
      403
    );
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  if (user.twoFactorEnabled) {
    await issueAndSendEmailOtp(user);
    const tempToken = signTempTwoFactorToken(user);
    return {
      requiresTwoFactor: true,
      tempToken,
      email: user.email,
    };
  }

  const sessionId = crypto.randomUUID();
  user.lastLogin = new Date();
  user.loginHistory = [
    { ipAddress: meta.ip || 'unknown', userAgent: meta.userAgent || 'unknown', status: 'SUCCESS' },
    ...(user.loginHistory || []),
  ].slice(0, 15);
  user.activeSessions = [
    { sessionId, ipAddress: meta.ip || 'unknown', userAgent: meta.userAgent || 'unknown' },
    ...(user.activeSessions || []),
  ].slice(0, 10);
  await user.save();

  const token = signAccessToken(user, sessionId);
  return { user, token };
};

const getUserProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return user;
};

const logoutUser = async (token, tokenPayload) => {
  const expiresAt = tokenPayload?.exp
    ? new Date(tokenPayload.exp * 1000)
    : new Date(Date.now() + 24 * 60 * 60 * 1000);

  await TokenBlacklist.updateOne(
    { token },
    {
      $setOnInsert: {
        token,
        userId: tokenPayload.sub,
        expiresAt,
      },
    },
    { upsert: true }
  );

  if (tokenPayload?.sid) {
    await User.updateOne(
      { _id: tokenPayload.sub },
      { $pull: { activeSessions: { sessionId: tokenPayload.sid } } }
    );
  }
};

const listUsers = async (filter = {}) => {
  return User.find(filter).sort({ createdAt: -1 });
};

const reviewUserApproval = async (targetUserId, { action, approvedDepartments, rejectionReason }, reviewerUser) => {
  const user = await User.findById(targetUserId);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (reviewerUser.role === 'Superintendent' && user.role !== 'Doctor') {
    throw new AppError('Superintendents can only approve or reject Doctor accounts', 403);
  }

  if (action === 'APPROVE') {
    user.approvalStatus = 'APPROVED';
    user.isActive = true;
    user.approvedDepartments =
      Array.isArray(approvedDepartments) && approvedDepartments.length > 0
        ? approvedDepartments
        : user.requestedDepartments;
    user.approvedBy = reviewerUser._id.toString();
    user.approvedAt = new Date();
    user.rejectionReason = null;
  } else {
    user.approvalStatus = 'REJECTED';
    user.isActive = false;
    user.approvedDepartments = [];
    user.rejectionReason = rejectionReason || `Rejected by ${reviewerUser.role}`;
  }

  await user.save();
  return user;
};

const verifyTwoFactorOtp = async ({ tempToken, otp }, meta = {}) => {
  let decoded;
  try {
    decoded = jwt.verify(tempToken, config.jwtSecret);
  } catch {
    throw new AppError('2FA session expired or invalid. Please log in again.', 401);
  }

  if (decoded.purpose !== '2fa_otp') {
    throw new AppError('Invalid 2FA verification token', 401);
  }

  const user = await User.findById(decoded.sub).select(
    '+twoFactorOtpHash +twoFactorOtpExpiresAt +twoFactorOtpAttempts'
  );
  if (!user || !user.isActive) {
    throw new AppError('User account not found or inactive', 401);
  }

  if (!user.twoFactorOtpHash || !user.twoFactorOtpExpiresAt) {
    throw new AppError('No active OTP found. Please request a new code.', 400);
  }

  if (user.twoFactorOtpExpiresAt < new Date()) {
    throw new AppError('OTP has expired. Please request a new code.', 401);
  }

  if ((user.twoFactorOtpAttempts || 0) >= 5) {
    throw new AppError('Too many failed OTP attempts. Please log in again.', 429);
  }

  const isValidOtp = await bcrypt.compare(String(otp).trim(), user.twoFactorOtpHash);
  if (!isValidOtp) {
    user.twoFactorOtpAttempts = (user.twoFactorOtpAttempts || 0) + 1;
    await user.save();
    throw new AppError('Invalid verification code', 401);
  }

  const sessionId = crypto.randomUUID();
  user.twoFactorOtpHash = null;
  user.twoFactorOtpExpiresAt = null;
  user.twoFactorOtpAttempts = 0;
  user.lastLogin = new Date();
  user.loginHistory = [
    { ipAddress: meta.ip || 'unknown', userAgent: meta.userAgent || 'unknown', status: 'SUCCESS' },
    ...(user.loginHistory || []),
  ].slice(0, 15);
  user.activeSessions = [
    { sessionId, ipAddress: meta.ip || 'unknown', userAgent: meta.userAgent || 'unknown' },
    ...(user.activeSessions || []),
  ].slice(0, 10);
  await user.save();

  const token = signAccessToken(user, sessionId);
  return { user, token };
};

const resendTwoFactorOtp = async ({ tempToken }) => {
  let decoded;
  try {
    decoded = jwt.verify(tempToken, config.jwtSecret);
  } catch {
    throw new AppError('2FA session expired or invalid. Please log in again.', 401);
  }

  if (decoded.purpose !== '2fa_otp') {
    throw new AppError('Invalid 2FA verification token', 401);
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    throw new AppError('User account not found or inactive', 401);
  }

  await issueAndSendEmailOtp(user);
  return { email: user.email };
};

module.exports = {
  signAccessToken,
  registerUser,
  loginUser,
  verifyTwoFactorOtp,
  resendTwoFactorOtp,
  getUserProfile,
  logoutUser,
  listUsers,
  reviewUserApproval,
};
