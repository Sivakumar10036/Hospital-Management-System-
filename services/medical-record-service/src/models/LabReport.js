const mongoose = require('mongoose');
const crypto = require('crypto');

const labReportSchema = new mongoose.Schema(
  {
    reportId: {
      type: String,
      unique: true,
      default: () => `LAB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      index: true,
    },
    patientId: { type: String, required: true, index: true },
    patientUserId: { type: String, required: true, index: true },
    testName: { type: String, required: true, trim: true },
    testType: { type: String, default: 'General', trim: true },
    requestedByDoctor: { type: String, required: true, trim: true },
    testDate: { type: Date, default: Date.now },
    status: { type: String, enum: ['PENDING', 'COMPLETED'], default: 'PENDING' },
    clinicalInstructions: { type: String, default: '' },
    resultSummary: { type: String, default: '' },
  },
  { timestamps: true }
);

const patientDocumentSchema = new mongoose.Schema(
  {
    documentId: {
      type: String,
      unique: true,
      default: () => `DOCM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      index: true,
    },
    patientId: { type: String, required: true, index: true },
    patientUserId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    fileType: { type: String, default: 'application/pdf' },
    fileContent: { type: String, required: true },
    uploadedByUserId: { type: String, required: true },
  },
  { timestamps: true }
);

const LabReport = mongoose.model('LabReport', labReportSchema);
const PatientDocument = mongoose.model('PatientDocument', patientDocumentSchema);

module.exports = { LabReport, PatientDocument };
