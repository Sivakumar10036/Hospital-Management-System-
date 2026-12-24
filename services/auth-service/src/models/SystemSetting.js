const mongoose = require('mongoose');

const systemSettingSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'global' },
    hospitalName: { type: String, default: 'MedCore Hospital' },
    hospitalAddress: { type: String, default: '100 Healthcare Avenue, Medical District' },
    contactPhone: { type: String, default: '+91-1800-MEDCORE' },
    contactEmail: { type: String, default: 'info@medcore-hms.local' },
    workingHours: { type: String, default: '08:00 - 20:00' },
    timeZone: { type: String, default: 'Asia/Kolkata' },
    dateFormat: { type: String, default: 'YYYY-MM-DD' },
    supportedLanguages: { type: [String], default: ['English'] },
    maintenanceMode: { type: Boolean, default: false },
    defaultAppointmentSlotMinutes: { type: Number, default: 30, min: 10, max: 120 },
    requireSuperintendentForDoctor: { type: Boolean, default: true },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true }
);

const SystemSetting = mongoose.model('SystemSetting', systemSettingSchema);

module.exports = SystemSetting;
