const { createProxyMiddleware } = require('http-proxy-middleware');
const config = require('../config/env');
const { authenticateJWT, authorizeRoles } = require('../middlewares/authMiddleware');

const createServiceProxy = (target, basePath = '') =>
  createProxyMiddleware({
    target: `${target}${basePath}`,
    changeOrigin: true,
    proxyTimeout: config.proxyTimeoutMs,
    timeout: config.proxyTimeoutMs,
    on: {
      error: (err, _req, res) => {
        console.error(`[API Gateway] Proxy error for ${target}${basePath}: ${err.message}`);
        if (res.headersSent) {
          return;
        }
        const isTimeout =
          err.code === 'ETIMEDOUT' ||
          err.code === 'ESOCKETTIMEDOUT';
        res.status(isTimeout ? 504 : 503).json({
          success: false,
          message: isTimeout
            ? 'Target service timed out. Please try again.'
            : 'Target service is currently unavailable.',
        });
      },
    },
  });

const authJwtUnlessPublic = (req, res, next) => {
  const publicPaths = ['/register', '/login'];
  if (publicPaths.includes(req.path)) {
    return next();
  }
  return authenticateJWT(req, res, next);
};

const registerProxyRoutes = (app) => {
  // /api/auth -> Auth Service (/auth)
  app.use('/api/auth', authJwtUnlessPublic, createServiceProxy(config.services.auth, '/auth'));

  // /api/patients -> Patient Service (/patients)
  app.use('/api/patients', authenticateJWT, createServiceProxy(config.services.patients, '/patients'));

  // /api/doctors -> Doctor Service (/doctors) with gateway RBAC for Admin-only mutations
  app.use(
    '/api/doctors',
    authenticateJWT,
    (req, res, next) => {
      if (req.method === 'POST' && req.path === '/') {
        return authorizeRoles('Admin', 'Superintendent')(req, res, next);
      }
      if (req.method === 'DELETE') {
        return authorizeRoles('Admin')(req, res, next);
      }
      return next();
    },
    createServiceProxy(config.services.doctors, '/doctors')
  );

  // /api/appointments -> Appointment Service (/appointments)
  app.use(
    '/api/appointments',
    authenticateJWT,
    createServiceProxy(config.services.appointments, '/appointments')
  );

  // /api/medical-records -> Medical Record Service (/medical-records)
  app.use(
    '/api/medical-records',
    authenticateJWT,
    (req, res, next) => {
      if (req.method === 'POST' || req.method === 'PUT') {
        return authorizeRoles('Doctor')(req, res, next);
      }
      return next();
    },
    createServiceProxy(config.services.medicalRecords, '/medical-records')
  );

  // /api/billing -> Billing Service (/bills, /payments)
  app.use(
    '/api/billing',
    authenticateJWT,
    (req, res, next) => {
      if (req.method === 'POST' && req.path.startsWith('/bills')) {
        return authorizeRoles('Admin', 'Superintendent')(req, res, next);
      }
      return next();
    },
    createServiceProxy(config.services.billing, '')
  );

  // /api/notifications -> Notification Service (/notifications)
  app.use(
    '/api/notifications',
    authenticateJWT,
    createServiceProxy(config.services.notifications, '/notifications')
  );
};

module.exports = registerProxyRoutes;
