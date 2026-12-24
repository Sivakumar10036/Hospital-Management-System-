const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const config = require('./src/config/env');
const connectDB = require('./src/config/db');
const { connectRabbitMQ } = require('./src/config/rabbitmq');
const { startOutboxRelay } = require('./src/events/outboxRelay');
const appointmentRoutes = require('./src/routes/appointmentRoutes');
const { errorHandler, AppError } = require('./src/middlewares/errorHandler');

const app = express();

app.use(helmet());
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json({ limit: '10kb' }));

if (config.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'appointment-service',
    status: 'healthy',
  });
});

app.use('/appointments', appointmentRoutes);

app.use((req, _res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found`, 404));
});

app.use(errorHandler);

const startServer = async () => {
  await connectDB();
  await connectRabbitMQ();
  startOutboxRelay();

  app.listen(config.port, () => {
    console.log(`[Appointment Service] Running on port ${config.port} (${config.nodeEnv})`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;
