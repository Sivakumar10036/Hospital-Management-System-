const mongoose = require('mongoose');
const crypto = require('crypto');

const adminAuditLogSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      unique: true,
      default: () => `AUD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      index: true,
    },
    actorUserId: { type: String, required: true, index: true },
    actorRole: { type: String, required: true },
    actorEmail: { type: String, default: '' },
    action: { type: String, required: true, index: true },
    targetResource: { type: String, default: '' },
    result: { type: String, enum: ['SUCCESS', 'FAILED', 'BLOCKED'], default: 'SUCCESS' },
    details: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AdminAuditLog', adminAuditLogSchema);
