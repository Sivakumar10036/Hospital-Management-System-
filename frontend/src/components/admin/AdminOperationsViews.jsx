import { useState } from 'react';
import { Calendar, DollarSign, Server, Sliders } from 'lucide-react';
import StatusBadge from '../StatusBadge';
import { billingApi, settingsApi } from '../../services/hmsApi';

export function AdminAppointmentsBillingView({
  appointments,
  doctors,
  bills,
  onReload,
  onError,
  onSuccess,
}) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [doctorFilter, setDoctorFilter] = useState('ALL');
  const [billForm, setBillForm] = useState({
    patientId: '',
    appointmentId: '',
    doctorId: '',
    consultationFee: 500,
  });

  const filtered = appointments.filter((a) => {
    if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
    if (doctorFilter !== 'ALL' && a.doctorId !== doctorFilter) return false;
    return true;
  });

  const handleGenerateBill = async (e) => {
    e.preventDefault();
    onError('');
    onSuccess('');
    try {
      const res = await billingApi.createBill({
        ...billForm,
        consultationFee: Number(billForm.consultationFee),
      });
      onSuccess(`Bill generated: ${res.data.bill.billId}`);
      setBillForm({ patientId: '', appointmentId: '', doctorId: '', consultationFee: 500 });
      await onReload();
    } catch (err) {
      onError(err.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0 }}>
            <Calendar size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Hospital Appointments ({filtered.length})
          </h3>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <select className="input" value={doctorFilter} onChange={(e) => setDoctorFilter(e.target.value)}>
              <option value="ALL">All Doctors</option>
              {doctors.map((d) => (
                <option key={d.doctorId} value={d.doctorId}>{d.fullName}</option>
              ))}
            </select>
            <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Appointment ID</th>
                <th>Patient ID</th>
                <th>Doctor ID</th>
                <th>Date & Time</th>
                <th>Type</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a.appointmentId}>
                  <td><code>{a.appointmentId}</code></td>
                  <td>{a.patientId}</td>
                  <td>{a.doctorId}</td>
                  <td>{a.appointmentDate} • {a.startTime}–{a.endTime}</td>
                  <td>{a.consultationType || 'In-person'}</td>
                  <td><StatusBadge status={a.status} /></td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="6" className="muted">No appointments found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>
          <DollarSign size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Generate Bill for Appointment ({bills.length} Total Bills)
        </h3>
        <form onSubmit={handleGenerateBill} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
          <input className="input" placeholder="Patient ID (PAT-...)" value={billForm.patientId} onChange={(e) => setBillForm({ ...billForm, patientId: e.target.value })} required />
          <input className="input" placeholder="Appointment ID (APT-...)" value={billForm.appointmentId} onChange={(e) => setBillForm({ ...billForm, appointmentId: e.target.value })} required />
          <input className="input" placeholder="Doctor ID (DOC-...)" value={billForm.doctorId} onChange={(e) => setBillForm({ ...billForm, doctorId: e.target.value })} required />
          <input className="input" type="number" placeholder="Fee (₹)" value={billForm.consultationFee} onChange={(e) => setBillForm({ ...billForm, consultationFee: e.target.value })} required />
          <button type="submit" className="btn btn-primary">Generate Bill</button>
        </form>
      </div>
    </div>
  );
}

export function AdminServicesView({ servicesHealth, onRefresh }) {
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ margin: 0 }}>
          <Server size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Microservices & Gateway Health Monitoring
        </h3>
        <button type="button" className="btn btn-outline" onClick={onRefresh}>Refresh Health Checks</button>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Service Name</th>
              <th>Status</th>
              <th>HTTP Status</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(servicesHealth).map(([name, info]) => (
              <tr key={name}>
                <td><strong style={{ textTransform: 'capitalize' }}>{name} Service</strong></td>
                <td><StatusBadge status={info.status === 'healthy' ? 'CONFIRMED' : 'CANCELLED'} /></td>
                <td>{info.statusCode || (info.status === 'healthy' ? 200 : 503)}</td>
                <td className="muted">{info.error || 'Operational via API Gateway'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminSystemConfigView({ systemSettings, onReload, onError, onSuccess }) {
  const [form, setForm] = useState({
    hospitalName: systemSettings?.hospitalName || 'MedCore Hospital',
    hospitalAddress: systemSettings?.hospitalAddress || '100 Healthcare Avenue',
    contactPhone: systemSettings?.contactPhone || '+91-1800-MEDCORE',
    contactEmail: systemSettings?.contactEmail || 'info@medcore-hms.local',
    workingHours: systemSettings?.workingHours || '08:00 - 20:00',
    defaultAppointmentSlotMinutes: systemSettings?.defaultAppointmentSlotMinutes || 30,
    timeZone: systemSettings?.timeZone || 'Asia/Kolkata',
    dateFormat: systemSettings?.dateFormat || 'YYYY-MM-DD',
    maintenanceMode: Boolean(systemSettings?.maintenanceMode),
    requireSuperintendentForDoctor: systemSettings?.requireSuperintendentForDoctor !== false,
  });

  const handleSave = async (e) => {
    e.preventDefault();
    onError('');
    onSuccess('');
    try {
      await settingsApi.updateSystemSettings({
        ...form,
        defaultAppointmentSlotMinutes: Number(form.defaultAppointmentSlotMinutes),
      });
      onSuccess('System configuration saved successfully.');
      await onReload();
    } catch (err) {
      onError(err.message);
    }
  };

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>
        <Sliders size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
        System Configuration
      </h3>
      <form onSubmit={handleSave} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
        <div>
          <label className="label">Hospital Name</label>
          <input className="input" value={form.hospitalName} onChange={(e) => setForm({ ...form, hospitalName: e.target.value })} required />
        </div>
        <div>
          <label className="label">Hospital Address</label>
          <input className="input" value={form.hospitalAddress} onChange={(e) => setForm({ ...form, hospitalAddress: e.target.value })} />
        </div>
        <div>
          <label className="label">Contact Phone</label>
          <input className="input" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
        </div>
        <div>
          <label className="label">Contact Email</label>
          <input className="input" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
        </div>
        <div>
          <label className="label">Working Hours</label>
          <input className="input" value={form.workingHours} onChange={(e) => setForm({ ...form, workingHours: e.target.value })} />
        </div>
        <div>
          <label className="label">Default Slot Duration (min)</label>
          <input className="input" type="number" min="10" max="120" value={form.defaultAppointmentSlotMinutes} onChange={(e) => setForm({ ...form, defaultAppointmentSlotMinutes: e.target.value })} />
        </div>
        <div>
          <label className="label">Time Zone</label>
          <input className="input" value={form.timeZone} onChange={(e) => setForm({ ...form, timeZone: e.target.value })} />
        </div>
        <div>
          <label className="label">Date Format</label>
          <input className="input" value={form.dateFormat} onChange={(e) => setForm({ ...form, dateFormat: e.target.value })} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input type="checkbox" checked={form.maintenanceMode} onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })} />
          <span>Maintenance Mode</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input type="checkbox" checked={form.requireSuperintendentForDoctor} onChange={(e) => setForm({ ...form, requireSuperintendentForDoctor: e.target.checked })} />
          <span>Require Approval for Doctors</span>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <button type="submit" className="btn btn-primary">Save System Configuration</button>
        </div>
      </form>
    </div>
  );
}
