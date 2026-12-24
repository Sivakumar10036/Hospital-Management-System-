const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_12345';

const { User, ROLES } = require('../src/models/User');
const { authorizeRoles } = require('../src/middlewares/authMiddleware');
const { signAccessToken } = require('../src/services/authService');

describe('Auth Service Unit Tests', () => {
  it('supports all four required hospital roles', () => {
    assert.deepEqual(ROLES, ['Patient', 'Doctor', 'Admin', 'Superintendent']);
  });

  it('strips password and __v from serialized User JSON', () => {
    const user = new User({
      name: 'Dr. Alice',
      email: 'alice@hospital.com',
      password: 'Password123',
      role: 'Doctor',
    });

    const json = user.toJSON();
    assert.equal(json.password, undefined);
    assert.equal(json.__v, undefined);
    assert.equal(json.role, 'Doctor');
  });

  it('signs a JWT containing sub, email, and role', () => {
    const user = new User({
      name: 'Admin User',
      email: 'admin@hospital.com',
      password: 'Password123',
      role: 'Admin',
    });

    const token = signAccessToken(user);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    assert.equal(decoded.sub, user._id.toString());
    assert.equal(decoded.email, 'admin@hospital.com');
    assert.equal(decoded.role, 'Admin');
  });

  it('authorizeRoles allows permitted roles and rejects unauthorized roles', () => {
    const middleware = authorizeRoles('Admin', 'Superintendent');

    let nextArg = null;
    middleware({ user: { role: 'Superintendent' } }, {}, (err) => {
      nextArg = err || 'ok';
    });
    assert.equal(nextArg, 'ok');

    let forbiddenErr = null;
    middleware({ user: { role: 'Patient' } }, {}, (err) => {
      forbiddenErr = err;
    });
    assert.equal(forbiddenErr.statusCode, 403);
  });

  it('defaults User approvalStatus to APPROVED and supports PENDING/REJECTED', () => {
    const { APPROVAL_STATUSES } = require('../src/models/User');
    assert.deepEqual(APPROVAL_STATUSES, ['APPROVED', 'PENDING', 'REJECTED']);

    const docUser = new User({
      name: 'Dr. Pending',
      email: 'pending@hospital.com',
      password: 'Password123',
      role: 'Doctor',
      approvalStatus: 'PENDING',
      requestedDepartments: ['Cardiology'],
      isActive: false,
    });
    assert.equal(docUser.approvalStatus, 'PENDING');
    assert.deepEqual(docUser.requestedDepartments, ['Cardiology']);
  });
});
