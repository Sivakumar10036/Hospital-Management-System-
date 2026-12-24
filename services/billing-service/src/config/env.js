const dotenv = require('dotenv');

dotenv.config();

const config = {
  port: parseInt(process.env.PORT, 10) || 5006,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/billing_db',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_jwt_secret_change_in_production',
  rabbitmqUrl: process.env.RABBITMQ_URL || 'amqp://localhost:5672',
  defaultConsultationFee: parseFloat(process.env.DEFAULT_CONSULTATION_FEE) || 500,
  maxEventRetries: parseInt(process.env.MAX_EVENT_RETRIES, 10) || 3,
  corsOrigin: process.env.CORS_ORIGIN || '*',
};

module.exports = config;
