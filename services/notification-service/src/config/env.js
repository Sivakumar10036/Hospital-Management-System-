const dotenv = require('dotenv');

dotenv.config();

const config = {
  port: parseInt(process.env.PORT, 10) || 5007,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/notification_db',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_jwt_secret_change_in_production',
  rabbitmqUrl: process.env.RABBITMQ_URL || 'amqp://localhost:5672',
  maxEventRetries: parseInt(process.env.MAX_EVENT_RETRIES, 10) || 3,
  email: {
    provider: process.env.EMAIL_PROVIDER || 'mock',
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'no-reply@hospital-hms.com',
  },
  corsOrigin: process.env.CORS_ORIGIN || '*',
};

module.exports = config;
