import {
  Activity,
  AlertTriangle,
  Building2,
  Calendar,
  RefreshCw,
  Server,
  Shield,
  Stethoscope,
  UserCheck,
  Users,
} from 'lucide-react';
import StatCard from '../StatCard';
import StatusBadge from '../StatusBadge';

export default function AdminHome({
  user,
  systemSettings,
  allUsers,
  pendingUsers,
  patients,
  doctors,
  appointments,
  auditLogs,
  servicesHealth,
  unreadCount,
  onNavigate,
  onRefresh,
}) {
  const departments = Array.from(new Set(doctors.map((d) => d.specialization || 'General')));
  const staffCount = allUsers.filter((u) => u.role !== 'Patient').length;
  const healthyServices = Object.values(servicesHealth).filter((s) => s.status === 'healthy').length;
  const totalServices = Object.keys(servicesHealth).length;

  const roleCounts = ['Patient', 'Doctor', 'Superintendent', 'Admin'].map((role) => ({
    role,
    count: allUsers.filter((u) => u.role === role).length,
  }));
  const maxRoleCount = Math.max(1, ...roleCounts.map((r) => r.count));

  const activeUsersCount = allUsers.filter((u) => u.isActive !== false).length;
  const inactiveUsersCount = allUsers.length - activeUsersCount;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Welcome Banner */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 60%, #0f766e 100%)',
          color: '#ffffff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <div style={{ fontSize: '0.82rem', opacity: 0.85, marginBottom: '0.25rem' }}>
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}{' '}
            • {systemSettings?.hospitalName || 'MedCore Hospital'}
          </div>
          <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#ffffff' }}>
            Welcome back, {user?.name || 'Administrator'}
          </h2>
          <p style={{ margin: '0.35rem 0 0', opacity: 0.9, fontSize: '0.9rem' }}>
            System Status: <strong>{systemSettings?.maintenanceMode ? 'Maintenance Mode' : 'Operational'}</strong> •{' '}
            {healthyServices}/{totalServices || 7} Microservices Healthy • {unreadCount} Unread Alerts
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn"
            style={{ background: '#ffffff', color: '#0f172a', fontWeight: 600 }}
            onClick={() => onNavigate('users')}
          >
            <Shield size={16} /> Manage Users ({pendingUsers.length} Pending)
          </button>
          <button
            type="button"
            className="btn"
            style={{ background: 'rgba(255,255,255,0.16)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.3)' }}
            onClick={onRefresh}
          >
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid-stats">
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('users')}>
          <StatCard label="Total Users" value={allUsers.length} icon={Users} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('patients')}>
          <StatCard label="Total Patients" value={patients.length} icon={Users} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('doctors')}>
          <StatCard label="Total Doctors" value={doctors.length} icon={Stethoscope} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('staff')}>
          <StatCard label="Hospital Staff" value={staffCount} icon={UserCheck} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('departments')}>
          <StatCard label="Departments" value={departments.length} icon={Building2} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('appointments')}>
          <StatCard label="Total Appointments" value={appointments.length} icon={Calendar} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('services')}>
          <StatCard label="Active Services" value={`${healthyServices}/${totalServices || 7}`} icon={Server} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('users')}>
          <StatCard label="Pending Approvals" value={pendingUsers.length} icon={AlertTriangle} />
        </div>
      </div>

      {/* Analytics & Recent Activity */}
      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0 }}>User Distribution by Role</h3>
            <span className="muted" style={{ fontSize: '0.85rem' }}>
              Active: {activeUsersCount} • Inactive: {inactiveUsersCount}
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {roleCounts.map((item) => {
              const widthPct = Math.max(8, Math.round((item.count / maxRoleCount) * 100));
              return (
                <div key={item.role}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '0.25rem' }}>
                    <strong>{item.role}</strong>
                    <span className="muted">{item.count} accounts</span>
                  </div>
                  <div style={{ background: '#e2e8f0', borderRadius: 999, height: 10, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${widthPct}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #0f766e, #0ea5e9)',
                        borderRadius: 999,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0 }}>Recent Security & Admin Activity</h3>
            <button type="button" className="btn btn-outline" onClick={() => onNavigate('audit')}>
              View Audit Logs
            </button>
          </div>
          {auditLogs.length === 0 ? (
            <p className="muted">No audit events recorded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {auditLogs.slice(0, 6).map((log, i) => (
                <div
                  key={log.eventId || i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingBottom: '0.55rem',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{log.action}</div>
                    <div className="muted" style={{ fontSize: '0.78rem' }}>
                      {log.actorEmail || log.actorRole} → {log.targetResource}
                    </div>
                  </div>
                  <StatusBadge status={log.result === 'FAILED' ? 'CANCELLED' : 'CONFIRMED'} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Microservices Health */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
          <h3 style={{ margin: 0 }}>
            <Activity size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Microservices Health Snapshot
          </h3>
          <button type="button" className="btn btn-outline" onClick={() => onNavigate('services')}>
            Service Management
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.6rem' }}>
          {Object.entries(servicesHealth).map(([name, info]) => (
            <div
              key={name}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '0.65rem 0.8rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontWeight: 600, fontSize: '0.85rem', textTransform: 'capitalize' }}>{name}</span>
              <StatusBadge status={info.status === 'healthy' ? 'CONFIRMED' : 'CANCELLED'} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
