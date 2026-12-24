const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_12345';

const { Patient, GENDERS, BLOOD_GROUPS } = require('../src/models/Patient');
const { canAccessPatient, canModifyPatient } = require('../src/middlewares/authMiddleware');

describe('Patient Service Unit Tests', () => {
  it('generates a PAT-YYYY-XXXXXX patientId automatically', () => {
    const patient = new Patient({
      userId: 'user-123',
      fullName: 'Jane Doe',
      dateOfBirth: '1995-05-15',
      gender: 'Female',
      phone: '+91-9876543210',
      email: 'jane@example.com',
      address: {
        street: '123 Main St',
        city: 'Chennai',
        state: 'TN',
        postalCode: '600001',
      },
      bloodGroup: 'O+',
      emergencyContact: {
        name: 'John Doe',
        relationship: 'Spouse',
        phone: '+91-9876543211',
      },
    });

    assert.match(patient.patientId, /^PAT-\d{4}-[A-F0-9]{6}$/);
    assert.ok(GENDERS.includes('Female'));
    assert.ok(BLOOD_GROUPS.includes('O+'));
  });

  it('enforces ownership and role-based access rules', () => {
    const patient = { userId: 'user-123' };

    assert.equal(canAccessPatient(patient, { userId: 'user-123', role: 'Patient' }), true);
    assert.equal(canAccessPatient(patient, { userId: 'other-user', role: 'Patient' }), false);
    assert.equal(canAccessPatient(patient, { userId: 'doc-1', role: 'Doctor' }), true);
    assert.equal(canAccessPatient(patient, { userId: 'admin-1', role: 'Admin' }), true);

    assert.equal(canModifyPatient(patient, { userId: 'user-123', role: 'Patient' }), true);
    assert.equal(canModifyPatient(patient, { userId: 'other-user', role: 'Patient' }), false);
    assert.equal(canModifyPatient(patient, { userId: 'doc-1', role: 'Doctor' }), false);
    assert.equal(canModifyPatient(patient, { userId: 'admin-1', role: 'Admin' }), true);
  });
});
