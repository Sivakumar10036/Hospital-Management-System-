const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const axios = require('axios');
const config = require('./src/config/env');
const apiLimiter = require('./src/middlewares/rateLimiter');
const registerProxyRoutes = require('./src/routes/proxyRoutes');
const errorHandler = require('./src/middlewares/errorHandler');

const app = express();

app.use(helmet());
app.use(cors({ origin: config.corsOrigin, credentials: true }));

if (config.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.use(apiLimiter);

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'api-gateway',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

app.get('/health/services', async (_req, res) => {
  const entries = Object.entries(config.services);
  const results = await Promise.all(
    entries.map(async ([name, url]) => {
      try {
        const response = await axios.get(`${url}/health`, { timeout: 2000 });
        return [name, { status: 'healthy', httpStatus: response.status }];
      } catch (error) {
        return [
          name,
          {
            status: 'unhealthy',
            reason: error.code || error.message,
          },
        ];
      }
    })
  );

  const servicesStatus = Object.fromEntries(results);
  const allHealthy = results.every(([, info]) => info.status === 'healthy');

  res.status(allHealthy ? 200 : 503).json({
    success: allHealthy,
    gateway: 'healthy',
    services: servicesStatus,
  });
});

registerProxyRoutes(app);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Gateway route ${req.originalUrl} not found`,
  });
});

app.use(errorHandler);

if (require.main === module) {
  app.listen(config.port, () => {
    console.log(`[API Gateway] Running on port ${config.port} (${config.nodeEnv})`);
  });
}

module.exports = app;
