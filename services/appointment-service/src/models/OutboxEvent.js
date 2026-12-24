const mongoose = require('mongoose');
const crypto = require('crypto');

const outboxEventSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      unique: true,
      default: () => crypto.randomUUID(),
    },
    eventType: {
      type: String,
      required: true,
    },
    routingKey: {
      type: String,
      required: true,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'PUBLISHED', 'FAILED'],
      default: 'PENDING',
      index: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    lastError: {
      type: String,
      default: null,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const OutboxEvent = mongoose.model('OutboxEvent', outboxEventSchema);

module.exports = OutboxEvent;
