const mongoose = require('mongoose');
const crypto = require('crypto');

const AUDIT_ACTIONS = ['CREATE', 'READ', 'READ_HISTORY', 'UPDATE', 'ACCESS_DENIED'];

const auditLogSchema = new mongoose.Schema(
  {
    auditId: {
      type: String,
      unique: true,
      default: () => `AUD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    },
    recordId: {
      type: String,
      default: null,
      index: true,
    },
    patientId: {
      type: String,
      default: null,
      index: true,
    },
    action: {
      type: String,
      enum: AUDIT_ACTIONS,
      required: true,
    },
    performedByUserId: {
      type: String,
      required: true,
      index: true,
    },
    performedByRole: {
      type: String,
      required: true,
    },
    reason: {
      type: String,
      default: null,
    },
    ipAddress: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'timestamp', updatedAt: false },
  }
);

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

module.exports = {
  AuditLog,
  AUDIT_ACTIONS,
};
