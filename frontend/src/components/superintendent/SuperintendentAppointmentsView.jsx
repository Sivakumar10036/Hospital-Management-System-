import { useState } from 'react';
import { Calendar, Download, Eye, FileSpreadsheet, Search } from 'lucide-react';
import StatusBadge from '../StatusBadge';
import { exportRowsToCsv } from '../../utils/excelExport';

export default function SuperintendentAppointmentsView({
  doctors,
  appointments,
  patientsMap,
  onDownloadDoctorWiseExcel,
}) {
  const [datePreset, setDatePreset] = useState('ALL');
  const [customDate, setCustomDate] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [doctorFilter, setDoctorFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedAppt, setSelectedAppt] = useState(null);

  const docById = doctors.reduce((acc, d) => {
    acc[d.doctorId] = d;
    return acc;
  }, {});

  const departments = ['ALL', ...Array.from(new Set(doctors.map((d) => d.specialization || 'General')))];

  const todayStr = new Date().toISOString().slice(0, 10);
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowStr = tomorrowDate.toISOString().slice(0, 10);
  const weekEndDate = new Date();
  weekEndDate.setDate(weekEndDate.getDate() + 7);
  const weekEndStr = weekEndDate.toISOString().slice(0, 10);

  const filtered = appointments.filter((appt) => {
    const doc = docById[appt.doctorId] || {};
    const dept = doc.specialization || 'General';
    if (deptFilter !== 'ALL' && dept !== deptFilter) return false;
    if (doctorFilter !== 'ALL' && appt.doctorId !== doctorFilter) return false;
    if (statusFilter !== 'ALL' && appt.status !== statusFilter) return false;

    if (datePreset === 'TODAY' && appt.appointmentDate !== todayStr) return false;
    if (datePreset === 'TOMORROW' && appt.appointmentDate !== tomorrowStr) return false;
    if (
      datePreset === 'WEEK' &&
      (appt.appointmentDate < todayStr || appt.appointmentDate > weekEndStr)
    ) {
      return false;
    }
    if (datePreset === 'CUSTOM' && customDate && appt.appointmentDate !== customDate) return false;

    const q = search.trim().toLowerCase();
    if (q) {
      const pName = (patientsMap[appt.patientId]?.fullName || '').toLowerCase();
      const dName = (doc.fullName || '').toLowerCase();
      if (
        !appt.appointmentId?.toLowerCase().includes(q) &&
        !appt.patientId?.toLowerCase().includes(q) &&
        !pName.includes(q) &&
        !dName.includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const handleExportCsv = () => {
    exportRowsToCsv({
      filename: `appointments-${todayStr}.csv`,
      headers: [
        'Appointment ID',
        'Doctor ID',
        'Doctor Name',
        'Department',
        'Patient ID',
        'Patient Name',
        'Date',
        'Time',
        'Type',
        'Status',
      ],
      rows: filtered.map((a) => [
        a.appointmentId,
        a.doctorId,
        docById[a.doctorId]?.fullName || a.doctorId,
        docById[a.doctorId]?.specialization || 'General',
        a.patientId,
        patientsMap[a.patientId]?.fullName || a.patientId,
        a.appointmentDate,
        `${a.startTime}-${a.endTime}`,
        a.consultationType || 'In-person',
        a.status,
      ]),
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Doctor-wise quick export bar */}
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.85rem',
        }}
      >
        <div>
          <h3 style={{ margin: 0 }}>
            <Calendar size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Hospital Appointment Monitoring ({filtered.length})
          </h3>
          <p className="muted" style={{ margin: '0.25rem 0 0', fontSize: '0.85rem' }}>
            Monitor appointments across all departments and export doctor-wise Excel workbooks.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onDownloadDoctorWiseExcel(doctorFilter === 'ALL' ? '' : doctorFilter)}
          >
            <FileSpreadsheet size={16} />
            {doctorFilter === 'ALL'
              ? 'Download All Doctor-Wise Excel (.xls)'
              : 'Download Selected Doctor Excel (.xls)'}
          </button>
          <button type="button" className="btn btn-outline" onClick={handleExportCsv}>
            <Download size={15} /> Export Filtered CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
          {[
            ['ALL', 'All Dates'],
            ['TODAY', 'Today'],
            ['TOMORROW', 'Tomorrow'],
            ['WEEK', 'This Week'],
            ['CUSTOM', 'Custom Date'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`btn ${datePreset === key ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setDatePreset(key)}
            >
              {label}
            </button>
          ))}
          {datePreset === 'CUSTOM' && (
            <input
              type="date"
              className="input"
              style={{ maxWidth: 180 }}
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
            />
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: '#64748b' }} />
            <input
              className="input"
              style={{ paddingLeft: '2rem' }}
              placeholder="Search appointment ID, patient, or doctor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="input" style={{ maxWidth: 200 }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            {departments.map((d) => (
              <option key={d} value={d}>{d === 'ALL' ? 'All Departments' : d}</option>
            ))}
          </select>
          <select className="input" style={{ maxWidth: 220 }} value={doctorFilter} onChange={(e) => setDoctorFilter(e.target.value)}>
            <option value="ALL">All Doctors</option>
            {doctors.map((d) => (
              <option key={d.doctorId} value={d.doctorId}>{d.fullName}</option>
            ))}
          </select>
          <select className="input" style={{ maxWidth: 180 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
        </div>
      </div>

      {/* Appointments Table */}
      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Appointment ID</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Department</th>
                <th>Date & Time</th>
                <th>Type</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => {
                const doc = docById[a.doctorId] || {};
                const pat = patientsMap[a.patientId];
                return (
                  <tr key={a.appointmentId}>
                    <td><code>{a.appointmentId}</code></td>
                    <td>{pat?.fullName || a.patientId}</td>
                    <td>{doc.fullName || a.doctorId}</td>
                    <td>{doc.specialization || 'General'}</td>
                    <td>{a.appointmentDate} • {a.startTime}–{a.endTime}</td>
                    <td>{a.consultationType || 'In-person'}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>
                      <button type="button" className="btn btn-outline" onClick={() => setSelectedAppt(a)}>
                        <Eye size={14} /> View
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan="8" className="muted">No appointments match the current filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedAppt && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>Appointment Details — {selectedAppt.appointmentId}</h3>
            <button type="button" className="btn btn-outline" onClick={() => setSelectedAppt(null)}>Close</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', marginTop: '0.85rem' }}>
            <div><strong>Patient:</strong> {patientsMap[selectedAppt.patientId]?.fullName || selectedAppt.patientId}</div>
            <div><strong>Doctor:</strong> {docById[selectedAppt.doctorId]?.fullName || selectedAppt.doctorId}</div>
            <div><strong>Date:</strong> {selectedAppt.appointmentDate}</div>
            <div><strong>Time:</strong> {selectedAppt.startTime} – {selectedAppt.endTime}</div>
            <div><strong>Type:</strong> {selectedAppt.consultationType || 'In-person'}</div>
            <div><strong>Status:</strong> <StatusBadge status={selectedAppt.status} /></div>
            <div style={{ gridColumn: '1 / -1' }}><strong>Reason:</strong> {selectedAppt.reason || '—'}</div>
          </div>
        </div>
      )}
    </div>
  );
}
