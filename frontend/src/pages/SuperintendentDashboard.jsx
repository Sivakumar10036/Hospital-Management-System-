import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BedDouble,
  Bell,
  Building2,
  Calendar,
  DollarSign,
  FileText,
  FlaskConical,
  HelpCircle,
  Pill,
  Scissors,
  Settings,
  Stethoscope,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import SettingsPage from './SettingsPage';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import {
  appointmentApi,
  authApi,
  billingApi,
  doctorApi,
  healthApi,
  medicalRecordApi,
  notificationApi,
  patientApi,
} from '../services/hmsApi';
import { exportDoctorWiseAppointmentsExcel } from '../utils/excelExport';
import SuperintendentHome from '../components/superintendent/SuperintendentHome';
import {
  SuperintendentDepartmentsView,
  SuperintendentDoctorsView,
  SuperintendentPatientsView,
  SuperintendentStaffView,
} from '../components/superintendent/SuperintendentPeopleViews';
import SuperintendentAppointmentsView from '../components/superintendent/SuperintendentAppointmentsView';
import {
  SuperintendentBedsView,
  SuperintendentEmergencyView,
  SuperintendentOTView,
  SuperintendentPharmacyView,
} from '../components/superintendent/SuperintendentHospitalOpsViews';
import {
  SuperintendentBillingView,
  SuperintendentLabView,
  SuperintendentMedicalRecordsView,
  SuperintendentReportsView,
} from '../components/superintendent/SuperintendentClinicalFinanceViews';
import {
  SuperintendentHelpView,
  SuperintendentNotificationsView,
  SuperintendentProfileView,
} from '../components/superintendent/SuperintendentAccountViews';

const NAV_ITEMS = [
  { key: 'overview', label: 'Dashboard', icon: Activity },
  { key: 'departments', label: 'Department Management', icon: Building2 },
  { key: 'doctors', label: 'Doctor Management', icon: Stethoscope },
  { key: 'staff', label: 'Staff Management', icon: UserCheck },
  { key: 'patients', label: 'Patient Management', icon: Users },
  { key: 'appointments', label: 'Appointment Monitoring', icon: Calendar },
  { key: 'beds', label: 'Bed & Ward Management', icon: BedDouble },
  { key: 'emergency', label: 'Emergency Management', icon: AlertTriangle },
  { key: 'ot', label: 'Operation Theatres', icon: Scissors },
  { key: 'lab', label: 'Laboratory Monitoring', icon: FlaskConical },
  { key: 'pharmacy', label: 'Pharmacy Monitoring', icon: Pill },
  { key: 'records', label: 'Medical Records', icon: FileText },
  { key: 'billing', label: 'Billing & Revenue', icon: DollarSign },
  { key: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'profile', label: 'My Profile', icon: User },
  { key: 'settings', label: 'Settings', icon: Settings },
  { key: 'help', label: 'Help & Support', icon: HelpCircle },
];

export default function SuperintendentDashboard() {
  const { user, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [labReports, setLabReports] = useState([]);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [bills, setBills] = useState([]);
  const [payments, setPayments] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [pendingDoctors, setPendingDoctors] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [servicesHealth, setServicesHealth] = useState({});

  const loadExecutiveData = async () => {
    setLoading(true);
    setError('');
    try {
      const results = await Promise.allSettled([
        doctorApi.list(),
        patientApi.listAll(),
        appointmentApi.listAll(),
        medicalRecordApi.listAllLabReports(),
        medicalRecordApi.listAll(),
        billingApi.listAllBills(),
        billingApi.listAllPayments(),
        authApi.getAllUsers(),
        authApi.getPendingUsers(),
        notificationApi.listMine(),
        healthApi.getServicesHealth(),
      ]);

      const [
        docRes,
        patRes,
        apptRes,
        labRes,
        medRes,
        billRes,
        payRes,
        usersRes,
        pendingRes,
        notifRes,
        healthRes,
      ] = results;

      if (docRes.status === 'fulfilled') setDoctors(docRes.value.data?.doctors || []);
      if (patRes.status === 'fulfilled') setPatients(patRes.value.data?.patients || []);
      if (apptRes.status === 'fulfilled') setAppointments(apptRes.value.data?.appointments || []);
      if (labRes.status === 'fulfilled') setLabReports(labRes.value.data?.reports || []);
      if (medRes.status === 'fulfilled') {
        setMedicalRecords(medRes.value.data?.records || []);
        setAuditLogs(medRes.value.data?.auditLogs || []);
      }
      if (billRes.status === 'fulfilled') setBills(billRes.value.data?.bills || []);
      if (payRes.status === 'fulfilled') setPayments(payRes.value.data?.payments || []);
      if (usersRes.status === 'fulfilled') setUsersList(usersRes.value.data?.users || []);
      if (pendingRes.status === 'fulfilled') setPendingDoctors(pendingRes.value.data?.users || []);
      if (notifRes.status === 'fulfilled') setNotifications(notifRes.value.data?.notifications || []);
      if (healthRes.status === 'fulfilled') setServicesHealth(healthRes.value.services || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExecutiveData();
  }, []);

  const handleReviewDoctor = async (docUser, action, requestedDepartments = []) => {
    setError('');
    setSuccess('');
    try {
      await authApi.reviewUserApproval(docUser._id, {
        action,
        approvedDepartments: action === 'APPROVE' ? requestedDepartments : [],
        rejectionReason: action === 'REJECT' ? 'Rejected by Superintendent' : undefined,
      });
      if (action === 'APPROVE') {
        const dept = (requestedDepartments && requestedDepartments[0]) || 'General Medicine';
        await doctorApi
          .create({
            userId: docUser._id,
            fullName: docUser.name.startsWith('Dr.') ? docUser.name : `Dr. ${docUser.name}`,
            specialization: dept,
            qualification: 'MBBS, MD',
            experience: 1,
            phone: docUser.phone || '+91-9000000000',
            email: docUser.email,
            consultationFee: 500,
          })
          .catch(() => {});
      }
      setSuccess(`Doctor request ${action === 'APPROVE' ? 'approved' : 'rejected'} successfully.`);
      await loadExecutiveData();
    } catch (err) {
      setError(err.message);
    }
  };

  const assignedDepartments = Array.isArray(user?.approvedDepartments)
    ? user.approvedDepartments.filter(Boolean)
    : [];
  const hasDeptScope = assignedDepartments.length > 0;
  const deptSet = new Set(assignedDepartments.map((d) => d.toLowerCase()));

  const scopedDoctors = hasDeptScope
    ? doctors.filter((d) => deptSet.has(String(d.specialization || 'General').toLowerCase()))
    : doctors;
  const scopedDoctorIds = new Set(scopedDoctors.map((d) => d.doctorId));

  const scopedAppointments = hasDeptScope
    ? appointments.filter((a) => scopedDoctorIds.has(a.doctorId))
    : appointments;
  const scopedPatientIds = new Set(scopedAppointments.map((a) => a.patientId));

  const scopedPatients = hasDeptScope
    ? patients.filter((p) => scopedPatientIds.has(p.patientId))
    : patients;

  const scopedLabReports = hasDeptScope
    ? labReports.filter(
        (r) => scopedPatientIds.has(r.patientId) || scopedDoctorIds.has(r.requestedByDoctor)
      )
    : labReports;

  const scopedMedicalRecords = hasDeptScope
    ? medicalRecords.filter(
        (m) => scopedDoctorIds.has(m.doctorId) || scopedPatientIds.has(m.patientId)
      )
    : medicalRecords;

  const scopedBills = hasDeptScope
    ? bills.filter((b) => scopedDoctorIds.has(b.doctorId))
    : bills;
  const scopedBillIds = new Set(scopedBills.map((b) => b.billId));
  const scopedPayments = hasDeptScope
    ? payments.filter((p) => scopedBillIds.has(p.billId) || scopedPatientIds.has(p.patientId))
    : payments;

  const scopedUsersList = usersList.filter((u) => {
    if (u.role === 'Admin' || u.role === 'Patient') return false;
    if (!hasDeptScope) return true;
    const uDepts = [
      ...(u.approvedDepartments || []),
      ...(u.requestedDepartments || []),
    ].map((d) => String(d).toLowerCase());
    return uDepts.some((d) => deptSet.has(d));
  });

  const scopedPendingDoctors = hasDeptScope
    ? pendingDoctors.filter((u) =>
        (u.requestedDepartments || ['General Medicine']).some((d) =>
          deptSet.has(String(d).toLowerCase())
        )
      )
    : pendingDoctors;

  const patientsMap = scopedPatients.reduce((acc, p) => {
    acc[p.patientId] = p;
    return acc;
  }, {});

  const handleDownloadDoctorWiseExcel = (selectedDoctorId = '') => {
    setSuccess('');
    exportDoctorWiseAppointmentsExcel({
      doctors: scopedDoctors,
      appointments: scopedAppointments,
      patientsMap,
      selectedDoctorId,
    });
    setSuccess(
      selectedDoctorId
        ? `Downloaded Excel sheet for doctor ${selectedDoctorId}.`
        : 'Downloaded Doctor-Wise Appointments Excel workbook (.xls).'
    );
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <DashboardLayout
      title="Superintendent Portal"
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      unreadCount={unreadCount}
      onNotificationClick={() => setActiveTab('notifications')}
    >
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />
      {loading && <LoadingSpinner label="Syncing hospital operations across microservices..." />}

      {activeTab === 'overview' && (
        <SuperintendentHome
          user={user}
          assignedDepartments={assignedDepartments}
          doctors={scopedDoctors}
          patients={scopedPatients}
          appointments={scopedAppointments}
          labReports={scopedLabReports}
          bills={scopedBills}
          usersList={scopedUsersList}
          pendingDoctors={scopedPendingDoctors}
          servicesHealth={servicesHealth}
          unreadCount={unreadCount}
          onNavigate={setActiveTab}
          onRefresh={loadExecutiveData}
          onDownloadDoctorWiseExcel={() => handleDownloadDoctorWiseExcel('')}
        />
      )}

      {activeTab === 'departments' && (
        <SuperintendentDepartmentsView
          doctors={scopedDoctors}
          appointments={scopedAppointments}
          usersList={scopedUsersList}
        />
      )}

      {activeTab === 'doctors' && (
        <SuperintendentDoctorsView
          doctors={scopedDoctors}
          pendingDoctors={scopedPendingDoctors}
          appointments={scopedAppointments}
          onReviewDoctor={handleReviewDoctor}
          onDownloadDoctorWiseExcel={handleDownloadDoctorWiseExcel}
        />
      )}

      {activeTab === 'staff' && <SuperintendentStaffView usersList={scopedUsersList} />}

      {activeTab === 'patients' && (
        <SuperintendentPatientsView patients={scopedPatients} appointments={scopedAppointments} />
      )}

      {activeTab === 'appointments' && (
        <SuperintendentAppointmentsView
          doctors={scopedDoctors}
          appointments={scopedAppointments}
          patientsMap={patientsMap}
          onDownloadDoctorWiseExcel={handleDownloadDoctorWiseExcel}
        />
      )}

      {activeTab === 'beds' && <SuperintendentBedsView patients={scopedPatients} />}

      {activeTab === 'emergency' && (
        <SuperintendentEmergencyView doctors={scopedDoctors} patients={scopedPatients} />
      )}

      {activeTab === 'ot' && <SuperintendentOTView doctors={scopedDoctors} patients={scopedPatients} />}

      {activeTab === 'pharmacy' && <SuperintendentPharmacyView />}

      {activeTab === 'lab' && <SuperintendentLabView labReports={scopedLabReports} />}

      {activeTab === 'records' && (
        <SuperintendentMedicalRecordsView
          medicalRecords={scopedMedicalRecords}
          auditLogs={auditLogs}
        />
      )}

      {activeTab === 'billing' && (
        <SuperintendentBillingView bills={scopedBills} payments={scopedPayments} doctors={scopedDoctors} />
      )}

      {activeTab === 'reports' && (
        <SuperintendentReportsView
          doctors={scopedDoctors}
          patients={scopedPatients}
          appointments={scopedAppointments}
          bills={scopedBills}
          labReports={scopedLabReports}
          onDownloadDoctorWiseExcel={handleDownloadDoctorWiseExcel}
        />
      )}

      {activeTab === 'notifications' && (
        <SuperintendentNotificationsView
          notifications={notifications}
          onReload={loadExecutiveData}
        />
      )}

      {activeTab === 'profile' && (
        <SuperintendentProfileView user={user} onProfileUpdated={refreshProfile} />
      )}

      {activeTab === 'settings' && <SettingsPage />}

      {activeTab === 'help' && <SuperintendentHelpView />}
    </DashboardLayout>
  );
}
