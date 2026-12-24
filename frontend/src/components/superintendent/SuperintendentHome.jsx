import {
  Activity,
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  FileSpreadsheet,
  FlaskConical,
  RefreshCw,
  Stethoscope,
  Users,
  UserCheck,
} from 'lucide-react';
import StatCard from '../StatCard';
import StatusBadge from '../StatusBadge';

export default function SuperintendentHome({
  user,
  assignedDepartments = [],
  doctors,
  patients,
  appointments,
  labReports,
  bills,
  usersList,
  pendingDoctors,
  servicesHealth,
  unreadCount,
  onNavigate,
  onRefresh,
  onDownloadDoctorWiseExcel,
}) {
  const today = new Date().toISOString().slice(0, 10);
  const todayAppts = appointments.filter((a) => a.appointmentDate === today);
  const completedAppts = appointments.filter((a) => a.status === 'COMPLETED');
  const pendingAppts = appointments.filter((a) => a.status === 'PENDING');
  const pendingLabs = labReports.filter((r) => r.status === 'PENDING');

  const totalRevenue = bills
    .filter((b) => b.paymentStatus === 'SUCCESS')
    .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);
  const pendingRevenue = bills
    .filter((b) => b.paymentStatus === 'PENDING')
    .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

  const departmentsMap = doctors.reduce((acc, doc) => {
    const dept = doc.specialization || 'General';
    if (!acc[dept]) acc[dept] = { doctors: 0, appointments: 0 };
    acc[dept].doctors += 1;
    return acc;
  }, {});

  const docSpecMap = doctors.reduce((acc, d) => {
    acc[d.doctorId] = d.specialization || 'General';
    return acc;
  }, {});

  appointments.forEach((a) => {
    const dept = docSpecMap[a.doctorId] || 'General';
    if (!departmentsMap[dept]) departmentsMap[dept] = { doctors: 0, appointments: 0 };
    departmentsMap[dept].appointments += 1;
  });

  const deptEntries = Object.entries(departmentsMap).sort((a, b) => b[1].appointments - a[1].appointments);
  const maxDeptAppts = Math.max(1, ...deptEntries.map(([, v]) => v.appointments));

  const healthyServices = Object.values(servicesHealth).filter((s) => s.status === 'healthy').length;
  const totalServices = Object.keys(servicesHealth).length;

  const staffCount = usersList.filter((u) => ['Doctor', 'Admin', 'Superintendent'].includes(u.role)).length;

  const recentActivity = [
    ...appointments.slice(0, 5).map((a) => ({
      id: a.appointmentId,
      title: `Appointment ${a.appointmentId} (${a.status})`,
      subtitle: `Doctor: ${a.doctorId} • Patient: ${a.patientId} • ${a.appointmentDate} ${a.startTime}`,
      status: a.status,
      time: a.updatedAt || a.createdAt,
    })),
    ...labReports.slice(0, 3).map((r) => ({
      id: r.reportId,
      title: `Lab Test: ${r.testName}`,
      subtitle: `Report ${r.reportId} • Patient ${r.patientId}`,
      status: r.status,
      time: r.updatedAt || r.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0))
    .slice(0, 6);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Welcome Banner */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 55%, #0f766e 100%)',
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
            • MedCore Hospital Operations Center
          </div>
          <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#ffffff' }}>
            Welcome back, {user?.name || 'Medical Superintendent'}
          </h2>
          <p style={{ margin: '0.35rem 0 0', opacity: 0.9, fontSize: '0.9rem' }}>
            {assignedDepartments.length > 0
              ? `Assigned Departments: ${assignedDepartments.join(', ')}`
              : 'Scope: All Hospital Departments'}{' '}
            • {healthyServices}/{totalServices || 7} Microservices Healthy • {unreadCount} Unread Alerts
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn"
            style={{ background: '#ffffff', color: '#0f172a', fontWeight: 600 }}
            onClick={onDownloadDoctorWiseExcel}
          >
            <FileSpreadsheet size={16} /> Doctor-Wise Appointments (.xls)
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

      {/* KPI Summary Cards */}
      <div className="grid-stats">
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('patients')}>
          <StatCard label="Total Patients" value={patients.length} icon={Users} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('doctors')}>
          <StatCard label="Total Doctors" value={doctors.length} icon={Stethoscope} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('staff')}>
          <StatCard label="Hospital Staff" value={staffCount || doctors.length} icon={UserCheck} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('departments')}>
          <StatCard label="Departments" value={deptEntries.length} icon={Building2} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('appointments')}>
          <StatCard label="Today's Appointments" value={todayAppts.length} icon={Calendar} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('appointments')}>
          <StatCard label="Completed Visits" value={completedAppts.length} icon={CheckCircle2} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('appointments')}>
          <StatCard label="Pending Appointments" value={pendingAppts.length} icon={Clock} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('lab')}>
          <StatCard label="Pending Lab Reports" value={pendingLabs.length} icon={FlaskConical} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('billing')}>
          <StatCard label="Collected Revenue" value={`₹${totalRevenue.toLocaleString()}`} icon={DollarSign} />
        </div>
        <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('doctors')}>
          <StatCard label="Pending Approvals" value={pendingDoctors.length} icon={AlertTriangle} />
        </div>
      </div>

      {/* Analytics & Activity Row */}
      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0 }}>Department Workload Distribution</h3>
            <button type="button" className="btn btn-outline" onClick={() => onNavigate('departments')}>
              View All
            </button>
          </div>
          {deptEntries.length === 0 ? (
            <p className="muted">No department data available yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {deptEntries.slice(0, 6).map(([dept, stats]) => {
                const widthPct = Math.max(8, Math.round((stats.appointments / maxDeptAppts) * 100));
                return (
                  <div key={dept}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '0.25rem' }}>
                      <strong>{dept}</strong>
                      <span className="muted">
                        {stats.doctors} Doctors • {stats.appointments} Appointments
                      </span>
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
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0 }}>Recent Hospital Activity</h3>
            <button type="button" className="btn btn-outline" onClick={() => onNavigate('appointments')}>
              Monitor All
            </button>
          </div>
          {recentActivity.length === 0 ? (
            <p className="muted">No recent hospital activity recorded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {recentActivity.map((item) => (
                <div
                  key={`${item.id}-${item.title}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                    paddingBottom: '0.6rem',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.title}</div>
                    <div className="muted" style={{ fontSize: '0.8rem' }}>{item.subtitle}</div>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Microservices & Financial Snapshot */}
      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Microservices Operational Health</h3>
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

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Financial & Revenue Snapshot</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <div style={{ padding: '0.85rem', borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0' }}>
              <div className="muted" style={{ fontSize: '0.8rem' }}>Collected Revenue</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#065f46' }}>
                ₹{totalRevenue.toLocaleString()}
              </div>
            </div>
            <div style={{ padding: '0.85rem', borderRadius: 10, background: '#fffbeb', border: '1px solid #fde68a' }}>
              <div className="muted" style={{ fontSize: '0.8rem' }}>Pending Receivables</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#92400e' }}>
                ₹{pendingRevenue.toLocaleString()}
              </div>
            </div>
          </div>
          <div style={{ marginTop: '0.85rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('billing')}>
              <Activity size={15} /> Open Billing Overview
            </button>
            <button type="button" className="btn btn-outline" onClick={() => onNavigate('reports')}>
              Generate Reports
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
