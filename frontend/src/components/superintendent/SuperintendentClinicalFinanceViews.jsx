import { BarChart3, DollarSign, Download, FileSpreadsheet, FileText, FlaskConical, Printer } from 'lucide-react';
import StatCard from '../StatCard';
import StatusBadge from '../StatusBadge';
import { exportRowsToCsv, exportWorkbookToExcel } from '../../utils/excelExport';

export function SuperintendentLabView({ labReports }) {
  const pending = labReports.filter((r) => r.status === 'PENDING').length;
  const completed = labReports.filter((r) => r.status === 'COMPLETED').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="grid-stats">
        <StatCard label="Total Lab Requests" value={labReports.length} icon={FlaskConical} />
        <StatCard label="Pending Tests" value={pending} icon={FlaskConical} />
        <StatCard label="Completed Reports" value={completed} icon={FlaskConical} />
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Laboratory Monitoring (Read-Only)</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Report ID</th>
                <th>Test Name</th>
                <th>Category</th>
                <th>Patient ID</th>
                <th>Requested By</th>
                <th>Test Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {labReports.map((r) => (
                <tr key={r.reportId}>
                  <td><code>{r.reportId}</code></td>
                  <td><strong>{r.testName}</strong></td>
                  <td>{r.testType || 'General'}</td>
                  <td>{r.patientId}</td>
                  <td>{r.requestedByDoctor}</td>
                  <td>{r.testDate ? String(r.testDate).slice(0, 10) : '—'}</td>
                  <td><StatusBadge status={r.status} /></td>
                </tr>
              ))}
              {labReports.length === 0 && (
                <tr><td colSpan="7" className="muted">No lab reports recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SuperintendentMedicalRecordsView({ medicalRecords, auditLogs }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="grid-stats">
        <StatCard label="Total Medical Records" value={medicalRecords.length} icon={FileText} />
        <StatCard label="Audit Log Events" value={auditLogs.length} icon={FileText} />
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Medical Records Monitoring (Read-Only Operational View)</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Record ID</th>
                <th>Patient ID</th>
                <th>Doctor ID</th>
                <th>Appointment ID</th>
                <th>Diagnosis</th>
                <th>Record Date</th>
              </tr>
            </thead>
            <tbody>
              {medicalRecords.map((rec) => (
                <tr key={rec.recordId}>
                  <td><code>{rec.recordId}</code></td>
                  <td>{rec.patientId}</td>
                  <td>{rec.doctorId}</td>
                  <td>{rec.appointmentId || '—'}</td>
                  <td>{rec.diagnosis}</td>
                  <td>{rec.recordDate ? String(rec.recordDate).slice(0, 10) : '—'}</td>
                </tr>
              ))}
              {medicalRecords.length === 0 && (
                <tr><td colSpan="6" className="muted">No medical records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Clinical Record Access Audit Trail</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Role</th>
                <th>User ID</th>
                <th>Record / Patient</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.slice(0, 15).map((log, i) => (
                <tr key={log._id || i}>
                  <td><strong>{log.action}</strong></td>
                  <td>{log.performedByRole}</td>
                  <td><code>{String(log.performedByUserId || '').slice(-6)}</code></td>
                  <td>{log.recordId || log.patientId || 'Hospital Overview'}</td>
                  <td>{log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}</td>
                </tr>
              ))}
              {auditLogs.length === 0 && (
                <tr><td colSpan="5" className="muted">No audit log entries yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SuperintendentBillingView({ bills, payments, doctors }) {
  const paidBills = bills.filter((b) => b.paymentStatus === 'SUCCESS');
  const pendingBills = bills.filter((b) => b.paymentStatus === 'PENDING');
  const totalRevenue = paidBills.reduce((s, b) => s + Number(b.totalAmount || 0), 0);
  const pendingAmount = pendingBills.reduce((s, b) => s + Number(b.totalAmount || 0), 0);

  const docById = doctors.reduce((acc, d) => {
    acc[d.doctorId] = d;
    return acc;
  }, {});

  const handleExportFinancials = () => {
    exportWorkbookToExcel({
      filename: `hospital-revenue-${new Date().toISOString().slice(0, 10)}.xls`,
      sheets: [
        {
          name: 'Bills Summary',
          headers: ['Bill ID', 'Patient ID', 'Doctor ID', 'Department', 'Total Amount', 'Status', 'Method'],
          rows: bills.map((b) => [
            b.billId,
            b.patientId,
            b.doctorId,
            docById[b.doctorId]?.specialization || 'General',
            Number(b.totalAmount || 0),
            b.paymentStatus,
            b.paymentMethod || '—',
          ]),
        },
      ],
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="grid-stats">
        <StatCard label="Collected Revenue" value={`₹${totalRevenue.toLocaleString()}`} icon={DollarSign} />
        <StatCard label="Pending Payments" value={`₹${pendingAmount.toLocaleString()}`} icon={DollarSign} />
        <StatCard label="Total Bills" value={bills.length} icon={FileText} />
        <StatCard label="Transactions" value={payments.length} icon={FileText} />
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ margin: 0 }}>Billing & Revenue Overview</h3>
          <button type="button" className="btn btn-primary" onClick={handleExportFinancials}>
            <FileSpreadsheet size={16} /> Export Financial Report (.xls)
          </button>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Bill ID</th>
                <th>Patient ID</th>
                <th>Doctor</th>
                <th>Department</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Method</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((b) => (
                <tr key={b.billId}>
                  <td><code>{b.billId}</code></td>
                  <td>{b.patientId}</td>
                  <td>{docById[b.doctorId]?.fullName || b.doctorId}</td>
                  <td>{docById[b.doctorId]?.specialization || 'General'}</td>
                  <td><strong>₹{Number(b.totalAmount || 0).toLocaleString()}</strong></td>
                  <td><StatusBadge status={b.paymentStatus} /></td>
                  <td>{b.paymentMethod || '—'}</td>
                </tr>
              ))}
              {bills.length === 0 && (
                <tr><td colSpan="7" className="muted">No billing records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SuperintendentReportsView({
  doctors,
  patients,
  appointments,
  bills,
  labReports,
  onDownloadDoctorWiseExcel,
}) {
  const handleExportFullHospitalExcel = () => {
    exportWorkbookToExcel({
      filename: `hospital-operations-report-${new Date().toISOString().slice(0, 10)}.xls`,
      sheets: [
        {
          name: 'Doctors',
          headers: ['Doctor ID', 'Full Name', 'Specialization', 'Experience', 'Fee'],
          rows: doctors.map((d) => [d.doctorId, d.fullName, d.specialization, d.experience, d.consultationFee]),
        },
        {
          name: 'Patients',
          headers: ['Patient ID', 'Full Name', 'Gender', 'Blood Group', 'Phone', 'Email'],
          rows: patients.map((p) => [p.patientId, p.fullName, p.gender, p.bloodGroup || '', p.phone, p.email]),
        },
        {
          name: 'Billing',
          headers: ['Bill ID', 'Patient ID', 'Doctor ID', 'Total Amount', 'Status'],
          rows: bills.map((b) => [b.billId, b.patientId, b.doctorId, Number(b.totalAmount || 0), b.paymentStatus]),
        },
        {
          name: 'Lab Reports',
          headers: ['Report ID', 'Test Name', 'Patient ID', 'Requested By', 'Status'],
          rows: labReports.map((r) => [r.reportId, r.testName, r.patientId, r.requestedByDoctor, r.status]),
        },
      ],
    });
  };

  const handleExportDoctorsCsv = () => {
    exportRowsToCsv({
      filename: `doctor-performance-${new Date().toISOString().slice(0, 10)}.csv`,
      headers: ['Doctor ID', 'Name', 'Department', 'Total Appointments', 'Completed', 'Pending'],
      rows: doctors.map((d) => {
        const list = appointments.filter((a) => a.doctorId === d.doctorId);
        return [
          d.doctorId,
          d.fullName,
          d.specialization,
          list.length,
          list.filter((a) => a.status === 'COMPLETED').length,
          list.filter((a) => a.status === 'PENDING').length,
        ];
      }),
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>
          <BarChart3 size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Reports & Analytics Center
        </h3>
        <p className="muted">
          Generate live operational reports from backend microservices in Excel (.xls), CSV, or PDF (Print).
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.85rem', marginTop: '1rem' }}>
          <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem' }}>
            <h4 style={{ margin: '0 0 0.35rem' }}>Doctor-Wise Appointments</h4>
            <p className="muted" style={{ fontSize: '0.85rem' }}>
              Multi-sheet Excel workbook with summary + individual sheet per doctor.
            </p>
            <button type="button" className="btn btn-primary" onClick={() => onDownloadDoctorWiseExcel('')}>
              <FileSpreadsheet size={15} /> Download Excel (.xls)
            </button>
          </div>

          <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem' }}>
            <h4 style={{ margin: '0 0 0.35rem' }}>Full Hospital Operations</h4>
            <p className="muted" style={{ fontSize: '0.85rem' }}>
              Doctors, Patients, Billing & Lab Reports in one Excel workbook.
            </p>
            <button type="button" className="btn btn-primary" onClick={handleExportFullHospitalExcel}>
              <Download size={15} /> Export Operations (.xls)
            </button>
          </div>

          <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem' }}>
            <h4 style={{ margin: '0 0 0.35rem' }}>Doctor Performance CSV</h4>
            <p className="muted" style={{ fontSize: '0.85rem' }}>
              Department & doctor appointment completion breakdown.
            </p>
            <button type="button" className="btn btn-outline" onClick={handleExportDoctorsCsv}>
              <Download size={15} /> Export CSV
            </button>
          </div>

          <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem' }}>
            <h4 style={{ margin: '0 0 0.35rem' }}>Print / Save PDF</h4>
            <p className="muted" style={{ fontSize: '0.85rem' }}>
              Print executive summary or save directly as PDF.
            </p>
            <button type="button" className="btn btn-outline" onClick={() => window.print()}>
              <Printer size={15} /> Print / PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
