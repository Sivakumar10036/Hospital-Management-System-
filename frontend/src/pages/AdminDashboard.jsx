import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  BedDouble,
  Bell,
  Building2,
  Calendar,
  HelpCircle,
  Lock,
  Server,
  Settings,
  Shield,
  ShieldAlert,
  Sliders,
  Stethoscope,
  User,
  UserCheck,
  UserPlus,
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
  notificationApi,
  patientApi,
  settingsApi,
} from '../services/hmsApi';
import AdminHome from '../components/admin/AdminHome';
import { AdminRolesView, AdminUsersView } from '../components/admin/AdminUsersRolesViews';
import {
  AdminDepartmentsView,
  AdminDoctorsView,
  AdminPatientsView,
  AdminStaffView,
} from '../components/admin/AdminEntitiesViews';
import {
  AdminAppointmentsBillingView,
  AdminServicesView,
  AdminSystemConfigView,
} from '../components/admin/AdminOperationsViews';
import {
  AdminAuditLogsView,
  AdminHelpView,
  AdminProfileView,
  AdminReportsView,
} from '../components/admin/AdminSecurityReportsViews';
import { SuperintendentBedsView } from '../components/superintendent/SuperintendentHospitalOpsViews';
import { SuperintendentNotificationsView } from '../components/superintendent/SuperintendentAccountViews';

const NAV_ITEMS = [
  { key: 'overview', label: 'Dashboard', icon: Activity },
  { key: 'users', label: 'User Management', icon: UserPlus },
  { key: 'roles', label: 'Roles & Permissions', icon: Lock },
  { key: 'patients', label: 'Patient Management', icon: Users },
  { key: 'doctors', label: 'Doctor Management', icon: Stethoscope },
  { key: 'staff', label: 'Staff Management', icon: UserCheck },
  { key: 'departments', label: 'Department Management', icon: Building2 },
  { key: 'appointments', label: 'Appointments & Billing', icon: Calendar },
  { key: 'services', label: 'Service Management', icon: Server },
  { key: 'beds', label: 'Bed & Ward Config', icon: BedDouble },
  { key: 'config', label: 'System Configuration', icon: Sliders },
  { key: 'audit', label: 'Security & Audit Logs', icon: ShieldAlert },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { key: 'profile', label: 'My Profile', icon: User },
  { key: 'settings', label: 'Settings', icon: Settings },
  { key: 'help', label: 'Help & Support', icon: HelpCircle },
];

export default function AdminDashboard() {
  const { user, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const [servicesHealth, setServicesHealth] = useState({});
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [bills, setBills] = useState([]);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [systemSettings, setSystemSettings] = useState(null);
  const [notifications, setNotifications] = useState([]);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const results = await Promise.allSettled([
        doctorApi.list(),
        patientApi.listAll(),
        appointmentApi.listAll(),
        billingApi.listAllBills(),
        healthApi.getServicesHealth(),
        authApi.getPendingUsers(),
        authApi.getAllUsers(),
        authApi.getRoles(),
        authApi.getAuditLogs(),
        settingsApi.getSystemSettings(),
        notificationApi.listMine(),
      ]);

      const [
        docRes,
        patRes,
        apptRes,
        billRes,
        healthRes,
        pendingRes,
        usersRes,
        rolesRes,
        auditRes,
        sysRes,
        notifRes,
      ] = results;

      if (docRes.status === 'fulfilled') setDoctors(docRes.value.data?.doctors || []);
      if (patRes.status === 'fulfilled') setPatients(patRes.value.data?.patients || []);
      if (apptRes.status === 'fulfilled') setAppointments(apptRes.value.data?.appointments || []);
      if (billRes.status === 'fulfilled') setBills(billRes.value.data?.bills || []);
      if (healthRes.status === 'fulfilled') setServicesHealth(healthRes.value.services || {});
      if (pendingRes.status === 'fulfilled') setPendingUsers(pendingRes.value.data?.users || []);
      if (usersRes.status === 'fulfilled') setAllUsers(usersRes.value.data?.users || []);
      if (rolesRes.status === 'fulfilled') setRoles(rolesRes.value.data?.roles || []);
      if (auditRes.status === 'fulfilled') setAuditLogs(auditRes.value.data?.logs || []);
      if (sysRes.status === 'fulfilled') setSystemSettings(sysRes.value.data?.settings || null);
      if (notifRes.status === 'fulfilled') setNotifications(notifRes.value.data?.notifications || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <DashboardLayout
      title="Admin Portal"
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      unreadCount={unreadCount}
      onNotificationClick={() => setActiveTab('notifications')}
    >
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />
      {loading && <LoadingSpinner label="Syncing system administration data..." />}

      {activeTab === 'overview' && (
        <AdminHome
          user={user}
          systemSettings={systemSettings}
          allUsers={allUsers}
          pendingUsers={pendingUsers}
          patients={patients}
          doctors={doctors}
          appointments={appointments}
          auditLogs={auditLogs}
          servicesHealth={servicesHealth}
          unreadCount={unreadCount}
          onNavigate={setActiveTab}
          onRefresh={loadOverview}
        />
      )}

      {activeTab === 'users' && (
        <AdminUsersView
          allUsers={allUsers}
          pendingUsers={pendingUsers}
          onReload={loadOverview}
          onError={setError}
          onSuccess={setSuccess}
        />
      )}

      {activeTab === 'roles' && (
        <AdminRolesView
          roles={roles}
          onReload={loadOverview}
          onError={setError}
          onSuccess={setSuccess}
        />
      )}

      {activeTab === 'patients' && (
        <AdminPatientsView
          patients={patients}
          appointments={appointments}
          onReload={loadOverview}
          onError={setError}
          onSuccess={setSuccess}
        />
      )}

      {activeTab === 'doctors' && (
        <AdminDoctorsView
          doctors={doctors}
          appointments={appointments}
          onReload={loadOverview}
          onError={setError}
          onSuccess={setSuccess}
        />
      )}

      {activeTab === 'staff' && (
        <AdminStaffView
          allUsers={allUsers}
          onReload={loadOverview}
          onError={setError}
          onSuccess={setSuccess}
        />
      )}

      {activeTab === 'departments' && (
        <AdminDepartmentsView doctors={doctors} appointments={appointments} allUsers={allUsers} />
      )}

      {activeTab === 'appointments' && (
        <AdminAppointmentsBillingView
          appointments={appointments}
          doctors={doctors}
          bills={bills}
          onReload={loadOverview}
          onError={setError}
          onSuccess={setSuccess}
        />
      )}

      {activeTab === 'services' && (
        <AdminServicesView servicesHealth={servicesHealth} onRefresh={loadOverview} />
      )}

      {activeTab === 'beds' && <SuperintendentBedsView patients={patients} />}

      {activeTab === 'config' && (
        <AdminSystemConfigView
          systemSettings={systemSettings}
          onReload={loadOverview}
          onError={setError}
          onSuccess={setSuccess}
        />
      )}

      {activeTab === 'audit' && <AdminAuditLogsView auditLogs={auditLogs} />}

      {activeTab === 'notifications' && (
        <SuperintendentNotificationsView notifications={notifications} onReload={loadOverview} />
      )}

      {activeTab === 'reports' && (
        <AdminReportsView
          allUsers={allUsers}
          patients={patients}
          doctors={doctors}
          appointments={appointments}
          bills={bills}
          auditLogs={auditLogs}
        />
      )}

      {activeTab === 'profile' && (
        <AdminProfileView user={user} onProfileUpdated={refreshProfile} />
      )}

      {activeTab === 'settings' && <SettingsPage />}

      {activeTab === 'help' && <AdminHelpView />}
    </DashboardLayout>
  );
}
