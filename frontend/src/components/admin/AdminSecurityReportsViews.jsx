import { useState } from 'react';
import { BarChart3, Download, FileSpreadsheet, HelpCircle, Printer, ShieldAlert, User } from 'lucide-react';
import StatusBadge from '../StatusBadge';
import { settingsApi } from '../../services/hmsApi';
import { exportDoctorWiseAppointmentsExcel, exportRowsToCsv, exportWorkbookToExcel } from '../../utils/excelExport';

export function AdminAuditLogsView({ auditLogs }) {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const actions = ['ALL', ...Array.from(new Set(auditLogs.map((l) => l.action).filter(Boolean)))];

  const filtered = auditLogs.filter((l) => {
    if (actionFilter !== 'ALL' && l.action !== actionFilter) return false;
    const q = search.trim().toLowerCase();
    return (
      !q ||
      l.actorEmail?.toLowerCase().includes(q) ||
      l.action?.toLowerCase().includes(q) ||
      l.targetResource?.toLowerCase().includes(q)
    );
  });

  const handleExportAuditCsv = () => {
    exportRowsToCsv({
      filename: `security-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`,
      headers: ['Event ID', 'Actor Role', 'Actor Email', 'Action', 'Target', 'Result', 'Timestamp'],
      rows: filtered.map((l) => [
        l.eventId || '',
        l.actorRole || '',
        l.actorEmail || '',
        l.action || '',
        l.targetResource || '',
        l.result || 'SUCCESS',
        l.createdAt ? new Date(l.createdAt).toISOString() : '',
      ]),
    });
  };

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
        <h3 style={{ margin: 0 }}>
          <ShieldAlert size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Security & Audit Logs ({filtered.length})
        </h3>
        <button type="button" className="btn btn-outline" onClick={handleExportAuditCsv}>
          <Download size={15} /> Export Audit CSV
        </button>
      </div>

      <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <input className="input" style={{ maxWidth: 260 }} placeholder="Search user, action, target..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input" style={{ maxWidth: 240 }} value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
          {actions.map((a) => (
            <option key={a} value={a}>{a === 'ALL' ? 'All Actions' : a}</option>
          ))}
        </select>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Event ID</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Target Resource</th>
              <th>Result</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((l, idx) => (
              <tr key={l.eventId || idx}>
                <td><code>{l.eventId || `EVT-${idx + 1}`}</code></td>
                <td>{l.actorEmail || l.actorRole} ({l.actorRole})</td>
                <td><strong>{l.action}</strong></td>
                <td>{l.targetResource}</td>
                <td><StatusBadge status={l.result === 'FAILED' ? 'CANCELLED' : 'CONFIRMED'} /></td>
                <td>{l.createdAt ? new Date(l.createdAt).toLocaleString() : '—'}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan="6" className="muted">No audit entries found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminReportsView({ allUsers, patients, doctors, appointments, bills, auditLogs }) {
  const patientsMap = patients.reduce((acc, p) => {
    acc[p.patientId] = p;
    return acc;
  }, {});

  const handleExportMasterWorkbook = () => {
    exportWorkbookToExcel({
      filename: `admin-system-report-${new Date().toISOString().slice(0, 10)}.xls`,
      sheets: [
        {
          name: 'Users',
          headers: ['User ID', 'Name', 'Email', 'Role', 'Approval', 'Active'],
          rows: allUsers.map((u) => [String(u._id), u.name, u.email, u.role, u.approvalStatus, u.isActive !== false ? 'Yes' : 'No']),
        },
        {
          name: 'Doctors',
          headers: ['Doctor ID', 'Full Name', 'Specialization', 'Fee'],
          rows: doctors.map((d) => [d.doctorId, d.fullName, d.specialization, d.consultationFee]),
        },
        {
          name: 'Patients',
          headers: ['Patient ID', 'Full Name', 'Email', 'Phone'],
          rows: patients.map((p) => [p.patientId, p.fullName, p.email, p.phone]),
        },
        {
          name: 'Bills',
          headers: ['Bill ID', 'Patient ID', 'Doctor ID', 'Total Amount', 'Status'],
          rows: bills.map((b) => [b.billId, b.patientId, b.doctorId, Number(b.totalAmount || 0), b.paymentStatus]),
        },
        {
          name: 'Audit Logs',
          headers: ['Event ID', 'Actor', 'Action', 'Target', 'Result'],
          rows: auditLogs.map((l) => [l.eventId || '', l.actorEmail || l.actorRole, l.action, l.targetResource, l.result]),
        },
      ],
    });
  };

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>
        <BarChart3 size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
        Enterprise Reports & Analytics
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.85rem', marginTop: '1rem' }}>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem' }}>
          <h4 style={{ margin: '0 0 0.35rem' }}>Full System Workbook</h4>
          <p className="muted" style={{ fontSize: '0.85rem' }}>Users, Doctors, Patients, Billing & Security Audit Logs in Excel.</p>
          <button type="button" className="btn btn-primary" onClick={handleExportMasterWorkbook}>
            <FileSpreadsheet size={15} /> Export System (.xls)
          </button>
        </div>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem' }}>
          <h4 style={{ margin: '0 0 0.35rem' }}>Doctor-Wise Appointments</h4>
          <p className="muted" style={{ fontSize: '0.85rem' }}>Multi-sheet Excel workbook grouped by doctor.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => exportDoctorWiseAppointmentsExcel({ doctors, appointments, patientsMap })}
          >
            <FileSpreadsheet size={15} /> Doctor-Wise Excel (.xls)
          </button>
        </div>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem' }}>
          <h4 style={{ margin: '0 0 0.35rem' }}>Print / Save PDF</h4>
          <p className="muted" style={{ fontSize: '0.85rem' }}>Generate printable PDF report of current dashboard view.</p>
          <button type="button" className="btn btn-outline" onClick={() => window.print()}>
            <Printer size={15} /> Print / PDF
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminProfileView({ user, onProfileUpdated }) {
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [msg, setMsg] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setMsg('');
    await settingsApi.updateProfile({ name, phone });
    setMsg('Admin profile updated.');
    if (onProfileUpdated) await onProfileUpdated();
  };

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>
        <User size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
        Administrator Profile
      </h3>
      {msg && <p style={{ color: '#0f766e', fontWeight: 600 }}>{msg}</p>}
      <form onSubmit={handleSave} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
        <div>
          <label className="label">Full Name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <label className="label">Email Address</label>
          <input className="input" value={user?.email || ''} disabled />
        </div>
        <div>
          <label className="label">Phone</label>
          <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div>
          <label className="label">Role</label>
          <input className="input" value="System Administrator" disabled />
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <button type="submit" className="btn btn-primary">Save Profile</button>
        </div>
      </form>
    </div>
  );
}

export function AdminHelpView() {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    await settingsApi.submitSupport({ subject, message, category: 'Admin Technical Support' });
    setStatus('Technical support ticket logged.');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="grid-2">
      <div className="card">
        <h3 style={{ marginTop: 0 }}>
          <HelpCircle size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Technical Support & Issue Reporting
        </h3>
        {status && <p style={{ color: '#0f766e', fontWeight: 600 }}>{status}</p>}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <input className="input" placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} required />
          <textarea className="input" rows={4} placeholder="Describe system issue..." value={message} onChange={(e) => setMessage(e.target.value)} required />
          <button type="submit" className="btn btn-primary">Submit Ticket</button>
        </form>
      </div>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Platform Architecture Notes</h3>
        <p className="muted">All Admin operations route through the Express API Gateway (`:8080`) to independent microservices with isolated MongoDB databases and RabbitMQ event messaging.</p>
      </div>
    </div>
  );
}
