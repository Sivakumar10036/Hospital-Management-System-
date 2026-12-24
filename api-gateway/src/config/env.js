const dotenv = require('dotenv');

dotenv.config();

const config = {
  port: parseInt(process.env.PORT, 10) || 8080,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_jwt_secret_change_in_production',
  proxyTimeoutMs: parseInt(process.env.PROXY_TIMEOUT_MS, 10) || 10000,
  corsOrigin: process.env.CORS_ORIGIN || '*',
  services: {
    auth: process.env.AUTH_SERVICE_URL || 'http://localhost:5001',
    patients: process.env.PATIENT_SERVICE_URL || 'http://localhost:5002',
    doctors: process.env.DOCTOR_SERVICE_URL || 'http://localhost:5003',
    appointments: process.env.APPOINTMENT_SERVICE_URL || 'http://localhost:5004',
    medicalRecords: process.env.MEDICAL_RECORD_SERVICE_URL || 'http://localhost:5005',
    billing: process.env.BILLING_SERVICE_URL || 'http://localhost:5006',
    notifications: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:5007',
  },
};

if (config.nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
}

module.exports = config;
