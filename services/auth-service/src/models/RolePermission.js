const mongoose = require('mongoose');

const DEFAULT_ROLE_PERMISSIONS = {
  Patient: {
    dashboardAccess: true,
    patientManagement: false,
    doctorManagement: false,
    appointmentManagement: true,
    departmentManagement: false,
    staffManagement: false,
    medicalRecordsAccess: true,
    prescriptionAccess: true,
    billingAccess: true,
    reportsAccess: false,
    systemConfiguration: false,
    userManagement: false,
  },
  Doctor: {
    dashboardAccess: true,
    patientManagement: true,
    doctorManagement: false,
    appointmentManagement: true,
    departmentManagement: false,
    staffManagement: false,
    medicalRecordsAccess: true,
    prescriptionAccess: true,
    billingAccess: false,
    reportsAccess: false,
    systemConfiguration: false,
    userManagement: false,
  },
  Superintendent: {
    dashboardAccess: true,
    patientManagement: true,
    doctorManagement: true,
    appointmentManagement: true,
    departmentManagement: true,
    staffManagement: true,
    medicalRecordsAccess: true,
    prescriptionAccess: false,
    billingAccess: true,
    reportsAccess: true,
    systemConfiguration: false,
    userManagement: false,
  },
  Admin: {
    dashboardAccess: true,
    patientManagement: true,
    doctorManagement: true,
    appointmentManagement: true,
    departmentManagement: true,
    staffManagement: true,
    medicalRecordsAccess: false,
    prescriptionAccess: false,
    billingAccess: true,
    reportsAccess: true,
    systemConfiguration: true,
    userManagement: true,
  },
};

const rolePermissionSchema = new mongoose.Schema(
  {
    roleName: {
      type: String,
      required: true,
      unique: true,
      enum: ['Patient', 'Doctor', 'Admin', 'Superintendent'],
    },
    description: { type: String, default: '' },
    permissions: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    updatedBy: { type: String, default: 'system' },
  },
  { timestamps: true }
);

const RolePermission = mongoose.model('RolePermission', rolePermissionSchema);

module.exports = { RolePermission, DEFAULT_ROLE_PERMISSIONS };
