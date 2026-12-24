const mongoose = require('mongoose');
const crypto = require('crypto');

const supportTicketSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      unique: true,
      default: () => `SUP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    },
    userId: { type: String, required: true, index: true },
    userRole: { type: String, required: true },
    category: {
      type: String,
      enum: ['SUPPORT', 'BUG_REPORT', 'ACCOUNT', 'BILLING'],
      default: 'SUPPORT',
    },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED'], default: 'OPEN' },
  },
  { timestamps: true }
);

const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);

module.exports = SupportTicket;
