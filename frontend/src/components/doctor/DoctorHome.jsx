import { useState } from 'react';
import {
  Bell,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus,
  FlaskConical,
  Pill,
  Stethoscope,
  User,
  Users,
} from 'lucide-react';
import StatCard from '../StatCard';
import StatusBadge from '../StatusBadge';

export default function DoctorHome({
  user,
  doctor,
  appointments,
  records,
  labReports,
  notifications,
  onNavigate,
  onStartConsultation,
  onCompleteAppointment,
  onViewPatient,
}) {
  const [upcomingFilter, setUpcomingFilter] = useState('THIS_WEEK');
  const [customDate, setCustomDate] = useState('');

  const todayStr = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);

  const weekEnd = new Date();
  weekEnd.setDate(weekEnd.getDate() + 7);
  const weekEndStr = weekEnd.toISOString().slice(0, 10);

  const todaysApts = appointments
    .filter((a) => a.appointmentDate === todayStr && a.status !== 'CANCELLED' && a.status !== 'REJECTED')
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const upcomingApts = appointments
    .filter((a) => ['PENDING', 'CONFIRMED'].includes(a.status))
    .filter((a) => {
      if (upcomingFilter === 'TODAY') return a.appointmentDate === todayStr;
      if (upcomingFilter === 'TOMORROW') return a.appointmentDate === tomorrowStr;
      if (upcomingFilter === 'THIS_WEEK') {
        return a.appointmentDate >= todayStr && a.appointmentDate <= weekEndStr;
      }
      if (upcomingFilter === 'CUSTOM' && customDate) return a.appointmentDate === customDate;
      return a.appointmentDate >= todayStr;
    })
    .sort((a, b) => `${a.appointmentDate}${a.startTime}`.localeCompare(`${b.appointmentDate}${b.startTime}`));

  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;
  const pendingCount = appointments.filter((a) => a.status === 'PENDING').length;
  const uniquePatients = new Set(appointments.map((a) => a.patientId)).size;
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const recentActivity = [
    ...appointments.slice(0, 4).map((a) => ({
      id: `apt-${a.appointmentId}`,
      title: `Appointment ${a.appointmentId} (${a.patientId}) — ${a.status}`,
      time: a.updatedAt || a.createdAt,
      status: a.status,
    })),
    ...records.slice(0, 3).map((r) => ({
      id: `rec-${r.recordId}`,
      title: `Consultation & Rx recorded (${r.recordId})`,
      time: r.createdAt,
      status: r.status || 'COMPLETED',
    })),
    ...labReports.slice(0, 2).map((l) => ({
      id: `lab-${l.reportId}`,
      title: `Lab request ${l.testName} (${l.reportId})`,
      time: l.updatedAt || l.createdAt,
      status: l.status,
    })),
  ]
    .filter((x) => x.time)
    .sort((a, b) => new Date(b.time) - new Date(a.time))
    .slice(0, 6);

  return (
    <div>
      <div className="welcome-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {doctor?.profilePicture || user?.profilePicture ? (
            <img
              src={doctor?.profilePicture || user?.profilePicture}
              alt={doctor?.fullName || user?.name}
              style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(255,255,255,0.5)' }}
            />
          ) : (
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.18)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Stethoscope size={26} />
            </div>
          )}
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700 }}>
              Welcome back, {doctor?.fullName || `Dr. ${user?.name}`}
            </h2>
            <p style={{ fontSize: '0.88rem', opacity: 0.9 }}>
              {doctor?.specialization || 'Medical Specialist'} • {doctor?.department || 'Clinical Dept'}
            </p>
          </div>
        </div>

        <div style={{ textAlign: 'right', fontSize: '0.85rem' }}>
          <div>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</div>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.4rem' }}>
            <span className="badge" style={{ background: doctor?.isAvailable ? '#16a34a' : '#dc2626', color: '#fff' }}>
              {doctor?.isAvailable ? 'Available' : 'Unavailable'}
            </span>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}
              onClick={() => onNavigate('notifications')}
            >
              <Bell size={14} /> {unreadCount}
            </button>
          </div>
        </div>
      </div>

      {/* 6 Summary Cards */}
      <div className="grid-stats">
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('appointments')}>
          <StatCard label="Total Appointments" value={appointments.length} icon={Calendar} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('appointments')}>
          <StatCard label="Today's Schedule" value={todaysApts.length} icon={Clock} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('appointments')}>
          <StatCard label="Upcoming" value={upcomingApts.length} icon={CalendarClock} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('consultation')}>
          <StatCard label="Completed Consultations" value={completedCount} icon={CheckCircle2} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('requests')}>
          <StatCard label="Pending Requests" value={pendingCount} icon={ClipboardList} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('patients')}>
          <StatCard label="Total Patients" value={uniquePatients} icon={Users} />
        </div>
      </div>

      <div className="grid-2">
        {/* Today's Schedule */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Today&apos;s Appointment Schedule</h3>
          </div>
          {todaysApts.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {todaysApts.map((apt) => (
                <div
                  key={apt.appointmentId}
                  style={{
                    padding: '0.75rem',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    background: 'var(--surface-alt)',
                  }}
                >
                  <div className="card-header" style={{ marginBottom: '0.35rem' }}>
                    <strong>
                      {apt.startTime}–{apt.endTime} • {apt.patientId}
                    </strong>
                    <StatusBadge status={apt.status} />
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                    {apt.consultationType || 'In-person'} • {apt.reason}
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onViewPatient(apt.patientId)}
                    >
                      <User size={13} /> Patient
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onStartConsultation(apt)}
                    >
                      Start Consultation
                    </button>
                    {apt.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onCompleteAppointment(apt.appointmentId)}
                      >
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">No appointments scheduled for today.</div>
          )}
        </div>

        {/* Upcoming Appointments with Date Filters */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Upcoming Appointments</h3>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {[
                { key: 'TODAY', label: 'Today' },
                { key: 'TOMORROW', label: 'Tomorrow' },
                { key: 'THIS_WEEK', label: 'This Week' },
                { key: 'CUSTOM', label: 'Custom' },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`tab-pill ${upcomingFilter === f.key ? 'active' : ''}`}
                  onClick={() => setUpcomingFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          {upcomingFilter === 'CUSTOM' && (
            <div className="form-group">
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
              />
            </div>
          )}
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Patient</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {upcomingApts.slice(0, 6).map((a) => (
                  <tr key={a.appointmentId}>
                    <td>
                      {a.appointmentDate} {a.startTime}
                    </td>
                    <td>{a.patientId}</td>
                    <td>
                      <StatusBadge status={a.status} />
                    </td>
                  </tr>
                ))}
                {upcomingApts.length === 0 && (
                  <tr>
                    <td colSpan={3} className="empty-state">
                      No upcoming appointments for this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Quick Actions & Recent Activity */}
      <div className="grid-2">
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.9rem' }}>
            Quick Actions
          </h3>
          <div className="quick-actions-grid">
            {[
              { key: 'requests', label: 'Appointment Requests', icon: ClipboardList },
              { key: 'availability', label: 'Manage Availability', icon: Clock },
              { key: 'consultation', label: 'Start Consultation', icon: Stethoscope },
              { key: 'prescriptions', label: 'Create Prescription', icon: Pill },
              { key: 'records', label: 'View Patient Records', icon: FilePlus },
              { key: 'labs', label: 'Add Lab Request', icon: FlaskConical },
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
                    <Icon size={18} />
                  </div>
                  <strong style={{ fontSize: '0.85rem' }}>{qa.label}</strong>
                </button>
              );
            })}
          </div>
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.75rem' }}>
            Recent Activity
          </h3>
          {recentActivity.map((act) => (
            <div
              key={act.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.5rem 0',
                borderBottom: '1px solid var(--border)',
                fontSize: '0.84rem',
              }}
            >
              <div>
                <div style={{ fontWeight: 500 }}>{act.title}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {new Date(act.time).toLocaleString()}
                </div>
              </div>
              <StatusBadge status={act.status} />
            </div>
          ))}
          {recentActivity.length === 0 && (
            <div className="empty-state">No recent activity yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
