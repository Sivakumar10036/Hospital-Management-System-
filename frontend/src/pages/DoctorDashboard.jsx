import { useEffect, useState } from 'react';
import {
  Bell,
  Calendar,
  CalendarCheck2,
  ClipboardList,
  Clock,
  CreditCard,
  FileText,
  FlaskConical,
  HelpCircle,
  LayoutDashboard,
  Pill,
  Settings,
  Sliders,
  Stethoscope,
  User,
  Users,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import DoctorHome from '../components/doctor/DoctorHome';
import DoctorAppointmentsView from '../components/doctor/DoctorAppointmentsView';
import DoctorScheduleView from '../components/doctor/DoctorScheduleView';
import DoctorPatientsView from '../components/doctor/DoctorPatientsView';
import ConsultationWorkspace from '../components/doctor/ConsultationWorkspace';
import {
  DoctorLabReportsView,
  DoctorMedicalRecordsView,
  DoctorPrescriptionsView,
} from '../components/doctor/DoctorClinicalViews';
import {
  DoctorEarningsView,
  DoctorProfileView,
} from '../components/doctor/DoctorAccountViews';
import PatientNotificationsView from '../components/patient/PatientNotificationsView';
import PatientHelpView from '../components/patient/PatientHelpView';
import SettingsPage from './SettingsPage';
import { useAuth } from '../context/AuthContext';
import {
  appointmentApi,
  billingApi,
  doctorApi,
  medicalRecordApi,
  notificationApi,
} from '../services/hmsApi';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'appointments', label: 'My Appointments', icon: Calendar },
  { key: 'requests', label: 'Appointment Requests', icon: ClipboardList },
  { key: 'patients', label: 'Patient Management', icon: Users },
  { key: 'schedule', label: 'My Schedule', icon: CalendarCheck2 },
  { key: 'availability', label: 'Availability', icon: Sliders },
  { key: 'consultation', label: 'Consultation', icon: Stethoscope },
  { key: 'prescriptions', label: 'Prescriptions', icon: Pill },
  { key: 'labs', label: 'Lab Requests & Reports', icon: FlaskConical },
  { key: 'records', label: 'Medical Records', icon: FileText },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'earnings', label: 'Earnings & Payments', icon: CreditCard },
  { key: 'profile', label: 'My Profile', icon: User },
  { key: 'settings', label: 'Settings', icon: Settings },
  { key: 'help', label: 'Help & Support', icon: HelpCircle },
];

export default function DoctorDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [records, setRecords] = useState([]);
  const [labReports, setLabReports] = useState([]);
  const [bills, setBills] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [selectedConsultApt, setSelectedConsultApt] = useState(null);
  const [rxPrefill, setRxPrefill] = useState(null);
  const [labPrefillPatientId, setLabPrefillPatientId] = useState('');

  const loadDoctorWorkspace = async (doc) => {
    const [aptRes, recRes, labRes, billRes, ntfRes] = await Promise.allSettled([
      appointmentApi.getByDoctor(doc.doctorId),
      medicalRecordApi.getByDoctor(doc.doctorId),
      medicalRecordApi.getDoctorLabReports(doc.doctorId),
      billingApi.getDoctorBills(doc.doctorId),
      notificationApi.listMine(),
    ]);

    if (aptRes.status === 'fulfilled') setAppointments(aptRes.value.data.appointments || []);
    if (recRes.status === 'fulfilled') setRecords(recRes.value.data.records || []);
    if (labRes.status === 'fulfilled') setLabReports(labRes.value.data.reports || []);
    if (billRes.status === 'fulfilled') setBills(billRes.value.data.bills || []);
    if (ntfRes.status === 'fulfilled') setNotifications(ntfRes.value.data.notifications || []);
  };

  const initializeDoctorDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const ntfRes = await notificationApi.listMine().catch(() => null);
      if (ntfRes?.data?.notifications) setNotifications(ntfRes.data.notifications);

      let docRes = await doctorApi.getMe().catch(() => null);
      if (!docRes?.data?.doctor) {
        docRes = await doctorApi
          .initMe({
            fullName: user?.name?.startsWith('Dr.') ? user.name : `Dr. ${user?.name || 'Doctor'}`,
            specialization: user?.approvedDepartments?.[0] || 'General Medicine',
          })
          .catch(() => null);
      }
      if (docRes?.data?.doctor) {
        setDoctor(docRes.data.doctor);
        await loadDoctorWorkspace(docRes.data.doctor);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    initializeDoctorDashboard();
  }, []);

  const refreshWorkspace = async () => {
    if (doctor) {
      await loadDoctorWorkspace(doctor);
    }
  };

  const handleCompleteAppointment = async (appointmentId) => {
    setError('');
    setSuccess('');
    try {
      await appointmentApi.updateStatus(appointmentId, 'COMPLETED');
      setSuccess(`Appointment ${appointmentId} marked as COMPLETED.`);
      await refreshWorkspace();
    } catch (err) {
      setError(err.message);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <DashboardLayout
      title="Doctor Portal"
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      unreadCount={unreadCount}
      onBellClick={() => setActiveTab('notifications')}
    >
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />
      {loading && <LoadingSpinner />}

      {!loading && !doctor && activeTab !== 'settings' && activeTab !== 'help' && (
        <div className="card" style={{ borderColor: 'var(--warning)' }}>
          <strong>Doctor Profile Pending Setup:</strong> Your Auth account ({user?.email}) is active,
          but an Admin has not yet linked a Doctor Profile (`DOC-...`) to your User ID (`{user?._id}`).
        </div>
      )}

      {activeTab === 'dashboard' && (
        <DoctorHome
          user={user}
          doctor={doctor}
          appointments={appointments}
          records={records}
          labReports={labReports}
          notifications={notifications}
          onNavigate={setActiveTab}
          onStartConsultation={(apt) => {
            setSelectedConsultApt(apt);
            setActiveTab('consultation');
          }}
          onCompleteAppointment={handleCompleteAppointment}
          onViewPatient={() => setActiveTab('patients')}
        />
      )}

      {activeTab === 'appointments' && (
        <DoctorAppointmentsView
          appointments={appointments}
          doctorId={doctor?.doctorId}
          mode="all"
          onRefresh={refreshWorkspace}
          onStartConsultation={(apt) => {
            setSelectedConsultApt(apt);
            setActiveTab('consultation');
          }}
        />
      )}

      {activeTab === 'requests' && (
        <DoctorAppointmentsView
          appointments={appointments}
          doctorId={doctor?.doctorId}
          mode="requests"
          onRefresh={refreshWorkspace}
          onStartConsultation={(apt) => {
            setSelectedConsultApt(apt);
            setActiveTab('consultation');
          }}
        />
      )}

      {activeTab === 'patients' && (
        <DoctorPatientsView
          appointments={appointments}
          onStartConsultation={(apt) => {
            setSelectedConsultApt(apt);
            setActiveTab('consultation');
          }}
        />
      )}

      {activeTab === 'schedule' && (
        <DoctorScheduleView
          doctor={doctor}
          mode="schedule"
          onUpdated={initializeDoctorDashboard}
        />
      )}

      {activeTab === 'availability' && (
        <DoctorScheduleView
          doctor={doctor}
          mode="availability"
          onUpdated={initializeDoctorDashboard}
        />
      )}

      {activeTab === 'consultation' && (
        <ConsultationWorkspace
          doctor={doctor}
          preselectedAppointment={selectedConsultApt}
          onCompleted={async (status, record) => {
            await refreshWorkspace();
            if (status === 'COMPLETED') {
              setSelectedConsultApt(null);
              setSuccess(`Consultation ${record?.recordId || ''} completed!`);
              setActiveTab('dashboard');
            }
          }}
          onGoToPrescription={(patientId, appointmentId) => {
            setRxPrefill({ patientId, appointmentId });
            setActiveTab('prescriptions');
          }}
          onGoToLabRequest={(patientId) => {
            setLabPrefillPatientId(patientId);
            setActiveTab('labs');
          }}
        />
      )}

      {activeTab === 'prescriptions' && (
        <DoctorPrescriptionsView
          doctor={doctor}
          records={records}
          prefill={rxPrefill}
          onCreated={refreshWorkspace}
        />
      )}

      {activeTab === 'labs' && (
        <DoctorLabReportsView
          doctor={doctor}
          labReports={labReports}
          prefillPatientId={labPrefillPatientId}
          onUpdated={refreshWorkspace}
        />
      )}

      {activeTab === 'records' && <DoctorMedicalRecordsView records={records} />}

      {activeTab === 'notifications' && (
        <PatientNotificationsView
          notifications={notifications}
          onRefresh={async () => {
            const res = await notificationApi.listMine();
            setNotifications(res.data.notifications || []);
          }}
        />
      )}

      {activeTab === 'earnings' && (
        <DoctorEarningsView bills={bills} appointments={appointments} />
      )}

      {activeTab === 'profile' && (
        <DoctorProfileView doctor={doctor} onUpdated={initializeDoctorDashboard} />
      )}

      {activeTab === 'settings' && <SettingsPage />}

      {activeTab === 'help' && <PatientHelpView />}
    </DashboardLayout>
  );
}
