const jwt = require('jsonwebtoken');
const config = require('../config/env');

/**
 * Verifies the Bearer JWT at the API Gateway and forwards decoded user headers downstream.
 */
const authenticateJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please provide a Bearer token.',
    });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication token is missing.',
    });
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = {
      userId: decoded.sub,
      email: decoded.email,
      role: decoded.role,
    };

    req.headers['x-user-id'] = decoded.sub;
    req.headers['x-user-role'] = decoded.role;
    req.headers['x-user-email'] = decoded.email;
    return next();
  } catch (error) {
    const message =
      error.name === 'TokenExpiredError'
        ? 'Authentication token has expired'
        : 'Invalid authentication token';
    return res.status(401).json({
      success: false,
      message,
    });
  }
};

/**
 * Gateway-level Role-Based Access Control middleware.
 */
const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Role '${req.user?.role || 'unknown'}' is not authorized to access this endpoint.`,
    });
  }
  return next();
};

module.exports = {
  authenticateJWT,
  authorizeRoles,
};
