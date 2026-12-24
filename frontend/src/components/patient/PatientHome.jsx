import {
  Bell,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  FlaskConical,
  Pill,
  Search,
  User,
} from 'lucide-react';
import StatCard from '../StatCard';
import StatusBadge from '../StatusBadge';

export default function PatientHome({
  user,
  patient,
  appointments,
  doctorsMap,
  records,
  bills,
  notifications,
  onNavigate,
  onCancelAppointment,
  onRescheduleClick,
}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const upcomingList = appointments
    .filter((a) => ['CONFIRMED', 'PENDING'].includes(a.status) && a.appointmentDate >= todayStr)
    .sort((a, b) => `${a.appointmentDate}${a.startTime}`.localeCompare(`${b.appointmentDate}${b.startTime}`));

  const nextAppointment = upcomingList[0] || null;
  const nextDoctor = nextAppointment ? doctorsMap[nextAppointment.doctorId] : null;

  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;
  const pendingAptCount = appointments.filter((a) => a.status === 'PENDING').length;
  const activePrescriptions = records.reduce(
    (sum, r) => sum + (r.prescriptionStatus === 'COMPLETED' ? 0 : (r.prescription || []).length),
    0
  );
  const pendingPayments = bills.filter((b) => b.paymentStatus === 'PENDING').length;
  const unreadNotifs = notifications.filter((n) => !n.isRead).length;

  // Build recent activity from real backend records
  const activities = [
    ...appointments.slice(0, 4).map((a) => ({
      id: `apt-${a.appointmentId}`,
      title: `Appointment ${a.status.toLowerCase()} (${a.appointmentId})`,
      time: a.updatedAt || a.createdAt,
      status: a.status,
    })),
    ...bills.slice(0, 3).map((b) => ({
      id: `bill-${b.billId}`,
      title: `Bill ${b.billId} — ₹${b.totalAmount}`,
      time: b.updatedAt || b.createdAt,
      status: b.paymentStatus,
    })),
    ...records.slice(0, 2).map((r) => ({
      id: `rec-${r.recordId}`,
      title: `Medical record added: ${r.diagnosis}`,
      time: r.recordDate || r.createdAt,
      status: 'COMPLETED',
    })),
  ]
    .filter((item) => item.time)
    .sort((a, b) => new Date(b.time) - new Date(a.time))
    .slice(0, 6);

  return (
    <div>
      <div className="welcome-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {user?.profilePicture || patient?.profilePicture ? (
            <img
              src={user?.profilePicture || patient?.profilePicture}
              alt={user?.name}
              style={{ width: 54, height: 54, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(255,255,255,0.5)' }}
            />
          ) : (
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.18)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <User size={26} />
            </div>
          )}
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700 }}>
              Welcome back, {patient?.fullName || user?.name}
            </h2>
            <p style={{ fontSize: '0.88rem', opacity: 0.9 }}>
              Stay on top of your appointments, prescriptions, and lab results.
            </p>
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: '0.85rem' }}>
          <div>{new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}</div>
          <button
            type="button"
            className="btn btn-sm"
            style={{ marginTop: '0.4rem', background: 'rgba(255,255,255,0.18)', color: '#fff' }}
            onClick={() => onNavigate('notifications')}
          >
            <Bell size={14} /> {unreadNotifs} Unread Alerts
          </button>
        </div>
      </div>

      {/* 6 Summary Cards */}
      <div className="grid-stats">
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('appointments')}>
          <StatCard label="Total Appointments" value={appointments.length} icon={Calendar} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('appointments')}>
          <StatCard label="Upcoming Appointments" value={upcomingList.length} icon={Clock} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('appointments')}>
          <StatCard label="Completed Visits" value={completedCount} icon={CheckCircle2} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('appointments')}>
          <StatCard label="Pending Appointments" value={pendingAptCount} icon={CalendarPlus} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('prescriptions')}>
          <StatCard label="Active Prescriptions" value={activePrescriptions} icon={Pill} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('billing')}>
          <StatCard label="Pending Payments" value={pendingPayments} icon={CreditCard} />
        </div>
      </div>

      <div className="grid-2">
        {/* Next Upcoming Appointment */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Next Upcoming Appointment</h3>
            {nextAppointment && <StatusBadge status={nextAppointment.status} />}
          </div>
          {nextAppointment ? (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '0.9rem' }}>
                <div className="stat-icon" style={{ borderRadius: '50%' }}>
                  <User size={20} />
                </div>
                <div>
                  <strong style={{ fontSize: '1rem' }}>
                    {nextDoctor?.fullName || nextAppointment.doctorId}
                  </strong>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    {nextDoctor?.specialization || 'Specialist'} • {nextDoctor?.department || 'Hospital Dept'}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: '0.88rem', display: 'grid', gap: '0.35rem', marginBottom: '1rem' }}>
                <div>
                  <strong>Date & Time:</strong> {nextAppointment.appointmentDate} ({nextAppointment.startTime} – {nextAppointment.endTime})
                </div>
                <div>
                  <strong>Consultation Type:</strong> {nextAppointment.consultationType || 'In-person'}
                </div>
                <div>
                  <strong>Reason:</strong> {nextAppointment.reason}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onNavigate('appointments')}
                >
                  View Details
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onRescheduleClick(nextAppointment)}
                >
                  Reschedule
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => onCancelAppointment(nextAppointment.appointmentId)}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <Calendar size={36} style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
              <p style={{ marginBottom: '0.85rem' }}>No upcoming appointments scheduled.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onNavigate('book')}
              >
                Book Appointment
              </button>
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.75rem' }}>
            Recent Activity
          </h3>
          {activities.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {activities.map((act) => (
                <div
                  key={act.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                    paddingBottom: '0.5rem',
                    borderBottom: '1px solid var(--border)',
                    fontSize: '0.85rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 500 }}>{act.title}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {new Date(act.time).toLocaleString()}
                    </div>
                  </div>
                  <StatusBadge status={act.status} />
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">No recent activity recorded yet.</div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: '0.9rem' }}>
          Quick Actions
        </h3>
        <div className="quick-actions-grid">
          {[
            { key: 'book', label: 'Book New Appointment', icon: CalendarPlus },
            { key: 'doctors', label: 'Find a Doctor', icon: Search },
            { key: 'records', label: 'View Medical Records', icon: FileText },
            { key: 'prescriptions', label: 'View Prescriptions', icon: Pill },
            { key: 'labs', label: 'Download Lab Reports', icon: FlaskConical },
            { key: 'billing', label: 'Make Payment', icon: CreditCard },
          ].map((qa) => {
            const Icon = qa.icon;
            return (
              <button
                key={qa.key}
                type="button"
                className="quick-action-card"
                onClick={() => onNavigate(qa.key)}
              >
                <div className="stat-icon">
                  <Icon size={20} />
                </div>
                <strong style={{ fontSize: '0.88rem' }}>{qa.label}</strong>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
