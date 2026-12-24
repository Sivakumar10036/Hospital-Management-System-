import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  CalendarPlus,
  CreditCard,
  FileText,
  FlaskConical,
  HelpCircle,
  LayoutDashboard,
  Pill,
  Search,
  Settings,
  User,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import PatientHome from '../components/patient/PatientHome';
import FindDoctorsView from '../components/patient/FindDoctorsView';
import BookAppointmentView from '../components/patient/BookAppointmentView';
import MyAppointmentsView from '../components/patient/MyAppointmentsView';
import {
  PatientLabReportsView,
  PatientMedicalRecordsView,
  PatientPrescriptionsView,
} from '../components/patient/PatientClinicalViews';
import PatientBillingView from '../components/patient/PatientBillingView';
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
  patientApi,
} from '../services/hmsApi';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'doctors', label: 'Find Doctors', icon: Search },
  { key: 'book', label: 'Book Appointment', icon: CalendarPlus },
  { key: 'appointments', label: 'My Appointments', icon: Calendar },
  { key: 'records', label: 'Medical Records', icon: FileText },
  { key: 'prescriptions', label: 'Prescriptions', icon: Pill },
  { key: 'labs', label: 'Lab Reports', icon: FlaskConical },
  { key: 'billing', label: 'Billing & Payments', icon: CreditCard },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'profile', label: 'My Profile', icon: User },
  { key: 'settings', label: 'Settings', icon: Settings },
  { key: 'help', label: 'Help & Support', icon: HelpCircle },
];

export default function PatientDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const [patient, setPatient] = useState(null);
  const [profileForm, setProfileForm] = useState({
    fullName: user?.name || '',
    dateOfBirth: '',
    gender: 'Male',
    phone: '',
    email: user?.email || '',
    bloodGroup: 'O+',
    address: { street: '', city: '', state: '', postalCode: '', country: 'India' },
    emergencyContact: { name: '', relationship: '', phone: '' },
  });

  const [doctors, setDoctors] = useState([]);
  const [preselectedDoctor, setPreselectedDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [records, setRecords] = useState([]);
  const [labReports, setLabReports] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [bills, setBills] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const doctorsMap = useMemo(
    () => Object.fromEntries(doctors.map((d) => [d.doctorId, d])),
    [doctors]
  );

  const loadDoctors = async (params = {}) => {
    try {
      const res = await doctorApi.list(params);
      setDoctors(res.data.doctors || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadPatientRecordsAndActivity = async (p) => {
    const [aptRes, recRes, labRes, docRes, billRes, payRes, ntfRes] = await Promise.allSettled([
      appointmentApi.getByPatient(p.patientId),
      medicalRecordApi.getByPatient(p.patientId),
      medicalRecordApi.getLabReports(p.patientId),
      medicalRecordApi.getDocuments(p.patientId),
      billingApi.getPatientBills(p.patientId),
      billingApi.getPatientPayments(p.patientId),
      notificationApi.listMine(),
    ]);

    if (aptRes.status === 'fulfilled') setAppointments(aptRes.value.data.appointments || []);
    if (recRes.status === 'fulfilled') setRecords(recRes.value.data.records || []);
    if (labRes.status === 'fulfilled') setLabReports(labRes.value.data.reports || []);
    if (docRes.status === 'fulfilled') setDocuments(docRes.value.data.documents || []);
    if (billRes.status === 'fulfilled') setBills(billRes.value.data.bills || []);
    if (payRes.status === 'fulfilled') setPayments(payRes.value.data.payments || []);
    if (ntfRes.status === 'fulfilled') setNotifications(ntfRes.value.data.notifications || []);
  };

  const initializeDashboard = async () => {
    setLoading(true);
    try {
      await loadDoctors();
      const ntfRes = await notificationApi.listMine().catch(() => null);
      if (ntfRes?.data?.notifications) setNotifications(ntfRes.data.notifications);

      const pRes = await patientApi.getMe().catch(() => null);
      if (pRes?.data?.patient) {
        const p = pRes.data.patient;
        setPatient(p);
        setProfileForm({
          fullName: p.fullName,
          dateOfBirth: p.dateOfBirth ? p.dateOfBirth.slice(0, 10) : '',
          gender: p.gender,
          phone: p.phone,
          email: p.email,
          bloodGroup: p.bloodGroup,
          address: p.address || { street: '', city: '', state: '', postalCode: '', country: 'India' },
          emergencyContact: p.emergencyContact || { name: '', relationship: '', phone: '' },
        });
        await loadPatientRecordsAndActivity(p);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    initializeDashboard();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = patient
        ? await patientApi.update(patient.patientId, profileForm)
        : await patientApi.create(profileForm);
      const saved = res.data.patient;
      setPatient(saved);
      setSuccess(patient ? 'Patient profile updated.' : `Patient profile created (${saved.patientId}).`);
      await loadPatientRecordsAndActivity(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    setError('');
    setSuccess('');
    try {
      await appointmentApi.cancel(appointmentId, 'Cancelled by patient');
      setSuccess(`Appointment ${appointmentId} cancelled.`);
      if (patient) await loadPatientRecordsAndActivity(patient);
    } catch (err) {
      setError(err.message);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <DashboardLayout
      title="Patient Portal"
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      unreadCount={unreadCount}
      onBellClick={() => setActiveTab('notifications')}
    >
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />
      {loading && <LoadingSpinner />}

      {activeTab === 'dashboard' && (
        <PatientHome
          user={user}
          patient={patient}
          appointments={appointments}
          doctorsMap={doctorsMap}
          records={records}
          bills={bills}
          notifications={notifications}
          onNavigate={setActiveTab}
          onCancelAppointment={handleCancelAppointment}
          onRescheduleClick={() => setActiveTab('appointments')}
        />
      )}

      {activeTab === 'doctors' && (
        <FindDoctorsView
          doctors={doctors}
          onRefreshDoctors={loadDoctors}
          onBookWithDoctor={(doc) => {
            setPreselectedDoctor(doc);
            setActiveTab('book');
          }}
        />
      )}

      {activeTab === 'book' && (
        <BookAppointmentView
          patient={patient}
          doctors={doctors}
          preselectedDoctor={preselectedDoctor}
          onBooked={async () => {
            if (patient) await loadPatientRecordsAndActivity(patient);
          }}
        />
      )}

      {activeTab === 'appointments' && (
        <MyAppointmentsView
          appointments={appointments}
          doctorsMap={doctorsMap}
          onCancel={handleCancelAppointment}
          onRescheduled={async () => {
            setSuccess('Appointment rescheduled successfully.');
            if (patient) await loadPatientRecordsAndActivity(patient);
          }}
        />
      )}

      {activeTab === 'records' && (
        <PatientMedicalRecordsView
          patient={patient}
          records={records}
          documents={documents}
          onDocumentUploaded={async () => {
            if (patient) await loadPatientRecordsAndActivity(patient);
          }}
        />
      )}

      {activeTab === 'prescriptions' && (
        <PatientPrescriptionsView records={records} doctorsMap={doctorsMap} />
      )}

      {activeTab === 'labs' && <PatientLabReportsView labReports={labReports} />}

      {activeTab === 'billing' && (
        <PatientBillingView
          bills={bills}
          payments={payments}
          onPaid={async () => {
            if (patient) await loadPatientRecordsAndActivity(patient);
          }}
        />
      )}

      {activeTab === 'notifications' && (
        <PatientNotificationsView
          notifications={notifications}
          onRefresh={async () => {
            const res = await notificationApi.listMine();
            setNotifications(res.data.notifications || []);
          }}
        />
      )}

      {activeTab === 'profile' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">My Patient Profile</h2>
            {patient && <span className="badge badge-info">{patient.patientId}</span>}
          </div>
          <form onSubmit={handleSaveProfile}>
            <div className="form-grid">
              <div className="form-group">
                <label>Full Name</label>
                <input
                  required
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Date of Birth</label>
                <input
                  type="date"
                  required
                  value={profileForm.dateOfBirth}
                  onChange={(e) => setProfileForm({ ...profileForm, dateOfBirth: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Gender</label>
                <select
                  value={profileForm.gender}
                  onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Blood Group</label>
                <select
                  value={profileForm.bloodGroup}
                  onChange={(e) => setProfileForm({ ...profileForm, bloodGroup: e.target.value })}
                >
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input
                  required
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  required
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Street</label>
                <input
                  required
                  value={profileForm.address.street}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      address: { ...profileForm.address, street: e.target.value },
                    })
                  }
                />
              </div>
              <div className="form-group">
                <label>City</label>
                <input
                  required
                  value={profileForm.address.city}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      address: { ...profileForm.address, city: e.target.value },
                    })
                  }
                />
              </div>
              <div className="form-group">
                <label>State</label>
                <input
                  required
                  value={profileForm.address.state}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      address: { ...profileForm.address, state: e.target.value },
                    })
                  }
                />
              </div>
              <div className="form-group">
                <label>Postal Code</label>
                <input
                  required
                  value={profileForm.address.postalCode}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      address: { ...profileForm.address, postalCode: e.target.value },
                    })
                  }
                />
              </div>
              <div className="form-group">
                <label>Emergency Contact Name</label>
                <input
                  required
                  value={profileForm.emergencyContact.name}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      emergencyContact: { ...profileForm.emergencyContact, name: e.target.value },
                    })
                  }
                />
              </div>
              <div className="form-group">
                <label>Emergency Relationship</label>
                <input
                  required
                  value={profileForm.emergencyContact.relationship}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      emergencyContact: {
                        ...profileForm.emergencyContact,
                        relationship: e.target.value,
                      },
                    })
                  }
                />
              </div>
              <div className="form-group">
                <label>Emergency Phone</label>
                <input
                  required
                  value={profileForm.emergencyContact.phone}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      emergencyContact: { ...profileForm.emergencyContact, phone: e.target.value },
                    })
                  }
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {patient ? 'Update Profile' : 'Create Profile'}
            </button>
          </form>
        </div>
      )}

      {activeTab === 'settings' && <SettingsPage />}

      {activeTab === 'help' && <PatientHelpView />}
    </DashboardLayout>
  );
}
