import axios from 'axios';
import api, { GATEWAY_ROOT_URL } from './api';

export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  verifyOtp: (payload) => api.post('/auth/verify-otp', payload).then((r) => r.data),
  resendOtp: (payload) => api.post('/auth/resend-otp', payload).then((r) => r.data),
  getProfile: () => api.get('/auth/profile').then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  getPendingUsers: () => api.get('/auth/admin/pending-users').then((r) => r.data),
  getAllUsers: () => api.get('/auth/admin/users').then((r) => r.data),
  reviewUserApproval: (id, payload) =>
    api.put(`/auth/admin/users/${id}/approval`, payload).then((r) => r.data),
  updateUser: (id, payload) => api.put(`/auth/admin/users/${id}`, payload).then((r) => r.data),
  resetUserPassword: (id, newPassword) =>
    api.post(`/auth/admin/users/${id}/reset-password`, { newPassword }).then((r) => r.data),
  getRoles: () => api.get('/auth/admin/roles').then((r) => r.data),
  updateRolePermissions: (roleName, payload) =>
    api.put(`/auth/admin/roles/${roleName}`, payload).then((r) => r.data),
  getAuditLogs: () => api.get('/auth/admin/audit-logs').then((r) => r.data),
};

export const patientApi = {
  listAll: () => api.get('/patients').then((r) => r.data),
  create: (payload) => api.post('/patients', payload).then((r) => r.data),
  getMe: () => api.get('/patients/me').then((r) => r.data),
  getById: (id) => api.get(`/patients/${id}`).then((r) => r.data),
  update: (id, payload) => api.put(`/patients/${id}`, payload).then((r) => r.data),
  deactivate: (id) => api.delete(`/patients/${id}`).then((r) => r.data),
  getAppointments: (id) => api.get(`/patients/${id}/appointments`).then((r) => r.data),
};

export const doctorApi = {
  list: (params) => api.get('/doctors', { params }).then((r) => r.data),
  getMe: () => api.get('/doctors/me').then((r) => r.data),
  initMe: (payload) => api.post('/doctors/me', payload).then((r) => r.data),
  getById: (id) => api.get(`/doctors/${id}`).then((r) => r.data),
  searchBySpecialization: (spec) =>
    api.get(`/doctors/specialization/${encodeURIComponent(spec)}`).then((r) => r.data),
  create: (payload) => api.post('/doctors', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/doctors/${id}`, payload).then((r) => r.data),
  deactivate: (id) => api.delete(`/doctors/${id}`).then((r) => r.data),
  getSchedule: (id, includeAppointments = false) =>
    api
      .get(`/doctors/${id}/schedule`, { params: { includeAppointments } })
      .then((r) => r.data),
  updateSchedule: (id, payload) => api.post(`/doctors/${id}/schedule`, payload).then((r) => r.data),
};

export const appointmentApi = {
  listAll: (params) => api.get('/appointments', { params }).then((r) => r.data),
  getAvailableSlots: (doctorId, date) =>
    api.get(`/appointments/available-slots/${doctorId}`, { params: { date } }).then((r) => r.data),
  book: (payload) => api.post('/appointments', payload).then((r) => r.data),
  getById: (id) => api.get(`/appointments/${id}`).then((r) => r.data),
  getByPatient: (patientId) => api.get(`/appointments/patient/${patientId}`).then((r) => r.data),
  getByDoctor: (doctorId) => api.get(`/appointments/doctor/${doctorId}`).then((r) => r.data),
  cancel: (id, cancellationReason) =>
    api.put(`/appointments/${id}/cancel`, { cancellationReason }).then((r) => r.data),
  accept: (id) => api.put(`/appointments/${id}/accept`).then((r) => r.data),
  reject: (id, reason) => api.put(`/appointments/${id}/reject`, { reason }).then((r) => r.data),
  suggestSlot: (id, payload) =>
    api.put(`/appointments/${id}/suggest-slot`, payload).then((r) => r.data),
  reschedule: (id, payload) =>
    api.put(`/appointments/${id}/reschedule`, payload).then((r) => r.data),
  updateStatus: (id, status) =>
    api.put(`/appointments/${id}/status`, { status }).then((r) => r.data),
};

export const medicalRecordApi = {
  listAll: () => api.get('/medical-records').then((r) => r.data),
  listAllLabReports: () => api.get('/medical-records/lab-reports').then((r) => r.data),
  create: (payload) => api.post('/medical-records', payload).then((r) => r.data),
  getById: (id, headers = {}) =>
    api.get(`/medical-records/${id}`, { headers }).then((r) => r.data),
  getByPatient: (patientId, headers = {}) =>
    api.get(`/medical-records/patient/${patientId}`, { headers }).then((r) => r.data),
  getByDoctor: (doctorId) =>
    api.get(`/medical-records/doctor/${doctorId}`).then((r) => r.data),
  update: (id, payload) => api.put(`/medical-records/${id}`, payload).then((r) => r.data),
  getLabReports: (patientId) =>
    api.get(`/medical-records/patient/${patientId}/lab-reports`).then((r) => r.data),
  getDoctorLabReports: (doctorId) =>
    api.get(`/medical-records/doctor/${doctorId}/lab-reports`).then((r) => r.data),
  createLabReport: (patientId, payload) =>
    api.post(`/medical-records/patient/${patientId}/lab-reports`, payload).then((r) => r.data),
  updateLabReport: (reportId, payload) =>
    api.put(`/medical-records/lab-reports/${reportId}`, payload).then((r) => r.data),
  getDocuments: (patientId) =>
    api.get(`/medical-records/patient/${patientId}/documents`).then((r) => r.data),
  uploadDocument: (patientId, payload) =>
    api.post(`/medical-records/patient/${patientId}/documents`, payload).then((r) => r.data),
};

export const billingApi = {
  listAllBills: () => api.get('/billing/bills').then((r) => r.data),
  listAllPayments: () => api.get('/billing/payments').then((r) => r.data),
  createBill: (payload) => api.post('/billing/bills', payload).then((r) => r.data),
  getBill: (id) => api.get(`/billing/bills/${id}`).then((r) => r.data),
  getPatientBills: (patientId, params) =>
    api.get(`/billing/bills/patient/${patientId}`, { params }).then((r) => r.data),
  getDoctorBills: (doctorId) =>
    api.get(`/billing/bills/doctor/${doctorId}`).then((r) => r.data),
  getPatientPayments: (patientId) =>
    api.get(`/billing/payments/patient/${patientId}`).then((r) => r.data),
  payBill: (payload, idempotencyKey) =>
    api
      .post('/billing/payments', payload, {
        headers: { 'Idempotency-Key': idempotencyKey },
      })
      .then((r) => r.data),
  getPayment: (id) => api.get(`/billing/payments/${id}`).then((r) => r.data),
};

export const notificationApi = {
  listMine: () => api.get('/notifications').then((r) => r.data),
  markRead: (id) => api.put(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.put('/notifications/read-all').then((r) => r.data),
  deleteNotification: (id) => api.delete(`/notifications/${id}`).then((r) => r.data),
  sendReminder: (payload) => api.post('/notifications/reminders', payload).then((r) => r.data),
  getPreferences: () => api.get('/notifications/preferences').then((r) => r.data),
  updatePreferences: (payload) => api.put('/notifications/preferences', payload).then((r) => r.data),
};

export const settingsApi = {
  updateProfile: (payload) => api.put('/auth/profile', payload).then((r) => r.data),
  changePassword: (payload) => api.put('/auth/change-password', payload).then((r) => r.data),
  getSettings: () => api.get('/auth/settings').then((r) => r.data),
  updatePreferences: (payload) => api.put('/auth/settings/preferences', payload).then((r) => r.data),
  updatePrivacy: (payload) => api.put('/auth/settings/privacy', payload).then((r) => r.data),
  toggleTwoFactor: (enabled) => api.put('/auth/settings/security/2fa', { enabled }).then((r) => r.data),
  revokeSession: (sessionId) => api.delete(`/auth/settings/sessions/${sessionId}`).then((r) => r.data),
  logoutAllDevices: () => api.post('/auth/logout-all').then((r) => r.data),
  deactivateAccount: (password) => api.post('/auth/settings/deactivate', { password }).then((r) => r.data),
  deleteAccount: (password) => api.delete('/auth/settings/account', { data: { password } }).then((r) => r.data),
  exportData: () => api.get('/auth/settings/export-data').then((r) => r.data),
  getSystemSettings: () => api.get('/auth/settings/system').then((r) => r.data),
  updateSystemSettings: (payload) => api.put('/auth/settings/system', payload).then((r) => r.data),
  submitSupport: (payload) => api.post('/auth/settings/support', payload).then((r) => r.data),
};

export const healthApi = {
  getServicesHealth: () =>
    axios.get(`${GATEWAY_ROOT_URL}/health/services`, { timeout: 5000 }).then((r) => r.data),
};
