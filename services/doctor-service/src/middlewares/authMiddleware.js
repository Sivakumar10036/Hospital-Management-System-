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
    if (!token) {
      return next(new AppError('Authentication token is missing.', 401));
    }

    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = {
      userId: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      approvedDepartments: decoded.approvedDepartments || [],
    };
    req.token = token;
    return next();
  } catch (error) {
    return next(error);
  }
};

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

const canModifyDoctor = (doctor, user) => {
  if (['Admin', 'Superintendent'].includes(user.role)) {
    return true;
  }
  return user.role === 'Doctor' && doctor.userId === user.userId;
};

module.exports = {
  authenticate,
  authorizeRoles,
  canModifyDoctor,
};
