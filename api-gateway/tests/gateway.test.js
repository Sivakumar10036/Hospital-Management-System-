const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'gateway_test_secret_123';
process.env.PATIENT_SERVICE_URL = 'http://127.0.0.1:59999';

const app = require('../server');

describe('API Gateway Integration Smoke Tests', () => {
  it('returns 200 for /health, 401 without token, 403 for unauthorized role, and 503 when service is down', async () => {
    const server = app.listen(0);
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      const healthRes = await fetch(`${baseUrl}/health`);
      assert.equal(healthRes.status, 200);
      const healthBody = await healthRes.json();
      assert.equal(healthBody.service, 'api-gateway');

      const noAuthRes = await fetch(`${baseUrl}/api/patients/PAT-1`);
      assert.equal(noAuthRes.status, 401);

      const patientToken = jwt.sign(
        { sub: 'u1', email: 'p@hospital.com', role: 'Patient' },
        process.env.JWT_SECRET
      );
      const rbacRes = await fetch(`${baseUrl}/api/doctors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${patientToken}`,
        },
        body: JSON.stringify({}),
      });
      assert.equal(rbacRes.status, 403);

      const adminToken = jwt.sign(
        { sub: 'a1', email: 'a@hospital.com', role: 'Admin' },
        process.env.JWT_SECRET
      );
      const unavailableRes = await fetch(`${baseUrl}/api/patients/PAT-1`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(unavailableRes.status, 503);
    } finally {
      server.close();
    }
  });
});
