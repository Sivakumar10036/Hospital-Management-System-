const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { User } = require('../models/User');
const TokenBlacklist = require('../models/TokenBlacklist');
const { AppError } = require('./errorHandler');

/**
 * Verifies the Bearer JWT, checks the blacklist, and attaches the authenticated user to req.user.
 */
const authenticate = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required. Please provide a Bearer token.', 401));
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return next(new AppError('Authentication token is missing.', 401));
    }

    const blacklisted = await TokenBlacklist.findOne({ token }).lean();
    if (blacklisted) {
      return next(new AppError('Token has been invalidated. Please log in again.', 401));
    }

    const decoded = jwt.verify(token, config.jwtSecret);
    if (decoded.purpose === '2fa_otp') {
      return next(new AppError('OTP verification required before accessing this resource.', 401));
    }
    const user = await User.findById(decoded.sub);

    if (!user) {
      return next(new AppError('User associated with this token no longer exists.', 401));
    }

    if (!user.isActive) {
      return next(new AppError('Your account has been deactivated. Contact an administrator.', 403));
    }

    if (decoded.tokenVersion !== undefined && decoded.tokenVersion !== user.tokenVersion) {
      return next(new AppError('Session has been invalidated. Please log in again.', 401));
    }

    if (decoded.sid && Array.isArray(user.activeSessions)) {
      const sessionExists = user.activeSessions.some((s) => s.sessionId === decoded.sid);
      if (!sessionExists) {
        return next(new AppError('This session was revoked. Please log in again.', 401));
      }
    }

    req.user = user;
    req.token = token;
    req.tokenPayload = decoded;
    return next();
  } catch (error) {
    return next(error);
  }
};

/**
 * Role-Based Access Control (RBAC) middleware factory.
 * Restricts route access to users whose role is in allowedRoles.
 * @param  {...string} allowedRoles
 */
const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required before role authorization.', 401));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError(
        `Access denied. Role '${req.user.role}' is not authorized to access this resource.`,
        403
      )
    );
  }

  return next();
};

const optionalAuthenticate = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }
    const token = authHeader.split(' ')[1];
    if (!token) return next();
    const decoded = jwt.verify(token, config.jwtSecret);
    if (decoded.purpose === '2fa_otp') {
      return next(new AppError('OTP verification required before accessing this resource.', 401));
    }
    const user = await User.findById(decoded.sub);
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional token on public registration
  }
  return next();
};

module.exports = {
  authenticate,
  optionalAuthenticate,
  authorizeRoles,
};
