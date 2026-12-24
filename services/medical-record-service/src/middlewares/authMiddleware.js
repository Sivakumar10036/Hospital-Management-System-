const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { AppError } = require('./errorHandler');

const authenticate = (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required. Please provide a Bearer token.', 401));
    }

    const token = authHeader.split(' ')[1];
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

const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return next(
      new AppError(
        `Access denied. Role '${req.user?.role}' is not authorized to perform this action.`,
        403
      )
    );
  }
  return next();
};

/**
 * Evaluates whether a user is authorized to read a medical record.
 * - Doctors: authorized for clinical care.
 * - Patients: authorized ONLY for their own records.
 * - Admin / Superintendent: denied by default unless explicit authorization headers
 *   ('x-medical-access-authorized: true' and 'x-access-reason') are provided.
 */
const checkReadAuthorization = (user, headers = {}, targetPatientUserId = null) => {
  if (user.role === 'Doctor') {
    return { allowed: true, reason: 'Doctor clinical access' };
  }

  if (user.role === 'Patient') {
    if (targetPatientUserId && targetPatientUserId === user.userId) {
      return { allowed: true, reason: 'Patient self-access' };
    }
    return { allowed: false, reason: 'Patient attempted to access another patient record' };
  }

  if (['Admin', 'Superintendent'].includes(user.role)) {
    const isExplicitlyAuthorized = headers['x-medical-access-authorized'] === 'true';
    const accessReason = headers['x-access-reason'];
    if (isExplicitlyAuthorized && accessReason && accessReason.trim().length >= 5) {
      return { allowed: true, reason: `Explicitly authorized ${user.role}: ${accessReason.trim()}` };
    }
    return {
      allowed: false,
      reason: `${user.role} access to sensitive medical records requires explicit authorization (x-medical-access-authorized: true and x-access-reason)`,
    };
  }

  return { allowed: false, reason: `Role '${user.role}' is not authorized` };
};

module.exports = {
  authenticate,
  authorizeRoles,
  checkReadAuthorization,
};
