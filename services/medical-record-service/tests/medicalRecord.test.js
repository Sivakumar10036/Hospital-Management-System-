const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_12345';

const MedicalRecord = require('../src/models/MedicalRecord');
const { checkReadAuthorization } = require('../src/middlewares/authMiddleware');

describe('Medical Record Service Unit Tests', () => {
  it('generates a REC-YYYY-XXXXXX recordId automatically', () => {
    const record = new MedicalRecord({
      patientId: 'PAT-2026-0001',
      patientUserId: 'user-p1',
      doctorId: 'DOC-2026-0001',
      doctorUserId: 'user-d1',
      appointmentId: 'APT-2026-0001',
      diagnosis: 'Seasonal Influenza',
      symptoms: ['Fever', 'Cough'],
      prescription: [
        {
          medicineName: 'Paracetamol 500mg',
          dosage: '1 tablet',
          frequency: 'Twice daily',
          duration: '5 days',
        },
      ],
      treatmentDetails: 'Rest and hydration',
    });

    assert.match(record.recordId, /^REC-\d{4}-[A-F0-9]{6}$/);
  });

  it('enforces strict RBAC including explicit Admin authorization', () => {
    // Patient self-access vs other patient
    assert.equal(checkReadAuthorization({ userId: 'u1', role: 'Patient' }, {}, 'u1').allowed, true);
    assert.equal(checkReadAuthorization({ userId: 'u2', role: 'Patient' }, {}, 'u1').allowed, false);

    // Doctor clinical access
    assert.equal(checkReadAuthorization({ userId: 'd1', role: 'Doctor' }, {}, 'u1').allowed, true);

    // Admin denied by default without explicit authorization + reason
    assert.equal(checkReadAuthorization({ userId: 'a1', role: 'Admin' }, {}, 'u1').allowed, false);

    // Admin allowed with explicit authorization headers
    assert.equal(
      checkReadAuthorization(
        { userId: 'a1', role: 'Admin' },
        {
          'x-medical-access-authorized': 'true',
          'x-access-reason': 'Compliance audit ticket #442',
        },
        'u1'
      ).allowed,
      true
    );
  });
});
