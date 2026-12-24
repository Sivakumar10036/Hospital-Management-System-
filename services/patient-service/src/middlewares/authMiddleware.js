const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { AppError } = require('./errorHandler');

/**
 * Stateless JWT verification using the shared JWT_SECRET.
 * Never queries the Auth Service database directly.
 */
const authenticate = (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required. Please provide a Bearer token.', 401));
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return next(new AppError('Authentication token is missing.', 401));
    }

    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = {
      userId: decoded.sub,
      email: decoded.email,
      role: decoded.role,
    };
    req.token = token;
    return next();
  } catch (error) {
    return next(error);
  }
};

/**
 * Role-based authorization middleware.
 */
const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required before role authorization.', 401));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError(
        `Access denied. Role '${req.user.role}' is not authorized to perform this action.`,
        403
      )
    );
  }

  return next();
};

/**
 * Ensures a Patient can only access or modify their own profile,
 * while privileged roles (Admin, Superintendent, Doctor where allowed) can access as permitted.
 */
const canAccessPatient = (patient, user) => {
  if (['Admin', 'Superintendent', 'Doctor'].includes(user.role)) {
    return true;
  }
  return user.role === 'Patient' && patient.userId === user.userId;
};

const canModifyPatient = (patient, user) => {
  if (['Admin', 'Superintendent'].includes(user.role)) {
    return true;
  }
  return user.role === 'Patient' && patient.userId === user.userId;
};

module.exports = {
  authenticate,
  authorizeRoles,
  canAccessPatient,
  canModifyPatient,
};
