const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_12345';

const { Doctor, DAYS_OF_WEEK } = require('../src/models/Doctor');
const { canModifyDoctor } = require('../src/middlewares/authMiddleware');

describe('Doctor Service Unit Tests', () => {
  it('generates a DOC-YYYY-XXXXXX doctorId with default schedule', () => {
    const doctor = new Doctor({
      userId: 'user-doc-1',
      fullName: 'Dr. Priya Sharma',
      specialization: 'Cardiology',
      qualification: 'MD, DM (Cardiology)',
      experience: 12,
      phone: '+91-9876543210',
      email: 'priya@hospital.com',
      consultationFee: 800,
    });

    assert.match(doctor.doctorId, /^DOC-\d{4}-[A-F0-9]{6}$/);
    assert.equal(DAYS_OF_WEEK.length, 7);
    assert.deepEqual(doctor.workingHours.toObject(), { start: '09:00', end: '17:00' });
  });

  it('enforces doctor modification permissions correctly', () => {
    const doctor = { userId: 'user-doc-1' };

    assert.equal(canModifyDoctor(doctor, { userId: 'user-doc-1', role: 'Doctor' }), true);
    assert.equal(canModifyDoctor(doctor, { userId: 'user-doc-2', role: 'Doctor' }), false);
    assert.equal(canModifyDoctor(doctor, { userId: 'patient-1', role: 'Patient' }), false);
    assert.equal(canModifyDoctor(doctor, { userId: 'admin-1', role: 'Admin' }), true);
  });
});
