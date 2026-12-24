const dotenv = require('dotenv');

dotenv.config();

const config = {
  port: parseInt(process.env.PORT, 10) || 5004,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/appointment_db',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_jwt_secret_change_in_production',
  rabbitmqUrl: process.env.RABBITMQ_URL || 'amqp://localhost:5672',
  doctorServiceUrl: process.env.DOCTOR_SERVICE_URL || 'http://localhost:5003',
  patientServiceUrl: process.env.PATIENT_SERVICE_URL || 'http://localhost:5002',
  outboxPollIntervalMs: parseInt(process.env.OUTBOX_POLL_INTERVAL_MS, 10) || 5000,
  corsOrigin: process.env.CORS_ORIGIN || '*',
};

if (config.nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
}

module.exports = config;
