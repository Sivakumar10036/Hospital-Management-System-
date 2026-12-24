import { useState } from 'react';
import { Download, FileText, FlaskConical, Pill, Upload } from 'lucide-react';
import { medicalRecordApi } from '../../services/hmsApi';
import StatusBadge from '../StatusBadge';
import AlertBanner from '../AlertBanner';

export function PatientMedicalRecordsView({ patient, records, documents, onDocumentUploaded }) {
  const [title, setTitle] = useState('');
  const [fileContent, setFileContent] = useState('');
  const [fileType, setFileType] = useState('text/plain');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 800 * 1024) {
      setError('File size must be under 800 KB');
      return;
    }
    setFileType(file.type || 'application/octet-stream');
    if (!title) setTitle(file.name);
    const reader = new FileReader();
    reader.onload = () => setFileContent(reader.result);
    reader.readAsDataURL(file);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!patient || !fileContent) return;
    setError('');
    setSuccess('');
    try {
      await medicalRecordApi.uploadDocument(patient.patientId, { title, fileType, fileContent });
      setTitle('');
      setFileContent('');
      setSuccess('Medical document uploaded.');
      if (onDocumentUploaded) await onDocumentUploaded();
    } catch (err) {
      setError(err.message);
    }
  };

  const downloadDocument = (doc) => {
    const a = document.createElement('a');
    a.href = doc.fileContent;
    a.download = doc.title || `${doc.documentId}.dat`;
    a.click();
  };

  const allergies = [
    ...(patient?.allergies || []),
    ...records.flatMap((r) => r.allergies || []),
  ];
  const conditions = [
    ...(patient?.chronicConditions || []),
    ...records.flatMap((r) => r.chronicConditions || []),
  ];

  return (
    <div>
      <div className="grid-2">
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>
            Allergies & Chronic Conditions
          </h3>
          <p style={{ fontSize: '0.88rem', marginBottom: '0.4rem' }}>
            <strong>Allergies:</strong> {[...new Set(allergies)].join(', ') || 'None recorded'}
          </p>
          <p style={{ fontSize: '0.88rem' }}>
            <strong>Chronic Conditions:</strong>{' '}
            {[...new Set(conditions)].join(', ') || 'None recorded'}
          </p>
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.75rem' }}>
            Upload Medical Document
          </h3>
          <AlertBanner type="error" message={error} onClose={() => setError('')} />
          <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />
          <form onSubmit={handleUpload} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <input
              required
              placeholder="Document title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ flex: 1, minWidth: 150 }}
            />
            <input type="file" onChange={handleFileChange} style={{ flex: 1, minWidth: 180 }} />
            <button type="submit" className="btn btn-primary btn-sm" disabled={!fileContent}>
              <Upload size={14} /> Upload
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>
          Consultation & Medical History
        </h3>
        {records.map((rec) => (
          <div key={rec.recordId} className="card" style={{ background: 'var(--surface-alt)' }}>
            <div className="card-header">
              <strong>
                {rec.recordId} — {rec.diagnosis}
              </strong>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {new Date(rec.recordDate).toLocaleDateString()} | Doctor: {rec.doctorId}
              </span>
            </div>
            <p style={{ fontSize: '0.88rem', marginBottom: '0.35rem' }}>
              <strong>Symptoms:</strong> {(rec.symptoms || []).join(', ')}
            </p>
            <p style={{ fontSize: '0.88rem', marginBottom: '0.35rem' }}>
              <strong>Treatment:</strong> {rec.treatmentDetails}
            </p>
            {rec.vitals && (rec.vitals.bloodPressure || rec.vitals.heartRate) && (
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                <strong>Vitals:</strong> BP {rec.vitals.bloodPressure || '—'} | HR{' '}
                {rec.vitals.heartRate || '—'} | Temp {rec.vitals.temperature || '—'} | SpO2{' '}
                {rec.vitals.oxygenSaturation || '—'}
              </p>
            )}
          </div>
        ))}
        {records.length === 0 && (
          <div className="empty-state">
            <FileText size={32} style={{ opacity: 0.45, marginBottom: '0.5rem' }} />
            <p>No medical records available yet.</p>
          </div>
        )}
      </div>

      {documents.length > 0 && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.75rem' }}>
            Uploaded Documents
          </h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Uploaded</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.documentId}>
                    <td>{doc.documentId}</td>
                    <td>{doc.title}</td>
                    <td>{new Date(doc.createdAt).toLocaleDateString()}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => downloadDocument(doc)}
                      >
                        <Download size={14} /> Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function PatientPrescriptionsView({ records, doctorsMap }) {
  const [filter, setFilter] = useState('ALL');
  const [selectedRx, setSelectedRx] = useState(null);

  const rxRecords = records
    .filter((r) => (r.prescription || []).length > 0)
    .filter((r) => (filter === 'ALL' ? true : (r.prescriptionStatus || 'ACTIVE') === filter));

  const downloadPrescriptionPdf = (rec) => {
    const doc = doctorsMap[rec.doctorId];
    const lines = [
      'MEDCORE HMS — OFFICIAL PRESCRIPTION',
      `Record / Rx ID: ${rec.recordId}`,
      `Doctor: ${doc?.fullName || rec.doctorId}`,
      `Date: ${new Date(rec.recordDate).toLocaleDateString()}`,
      `Diagnosis: ${rec.diagnosis}`,
      '',
      'Medicines:',
      ...(rec.prescription || []).map(
        (p, idx) =>
          `${idx + 1}. ${p.medicineName} — ${p.dosage}, ${p.frequency}, for ${p.duration}${p.instructions ? ` (${p.instructions})` : ''}`
      ),
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rec.recordId}-prescription.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">My Prescriptions</h2>
        <div className="tab-bar" style={{ marginBottom: 0 }}>
          {['ALL', 'ACTIVE', 'COMPLETED'].map((f) => (
            <button
              key={f}
              type="button"
              className={`tab-pill ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Rx ID</th>
              <th>Doctor</th>
              <th>Date</th>
              <th>Medicines</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rxRecords.map((rec) => (
              <tr key={rec.recordId}>
                <td>{rec.recordId}</td>
                <td>{doctorsMap[rec.doctorId]?.fullName || rec.doctorId}</td>
                <td>{new Date(rec.recordDate).toLocaleDateString()}</td>
                <td>{rec.prescription.map((p) => p.medicineName).join(', ')}</td>
                <td>
                  <StatusBadge
                    status={rec.prescriptionStatus === 'COMPLETED' ? 'COMPLETED' : 'CONFIRMED'}
                  />
                </td>
                <td style={{ display: 'flex', gap: '0.4rem' }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setSelectedRx(rec)}
                  >
                    View
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => downloadPrescriptionPdf(rec)}
                  >
                    <Download size={13} /> Download
                  </button>
                </td>
              </tr>
            ))}
            {rxRecords.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-state">
                  <Pill size={28} style={{ opacity: 0.45, marginBottom: '0.4rem' }} />
                  <div>No prescriptions found.</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedRx && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 520 }}>
            <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>
              Prescription {selectedRx.recordId}
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              Doctor: {doctorsMap[selectedRx.doctorId]?.fullName || selectedRx.doctorId} | Diagnosis:{' '}
              {selectedRx.diagnosis}
            </p>
            {selectedRx.prescription.map((p, i) => (
              <div
                key={i}
                style={{
                  padding: '0.6rem',
                  borderBottom: '1px solid var(--border)',
                  fontSize: '0.86rem',
                }}
              >
                <strong>{p.medicineName}</strong> — {p.dosage}, {p.frequency} ({p.duration})
                {p.instructions && <div style={{ color: 'var(--text-muted)' }}>{p.instructions}</div>}
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
              <button type="button" className="btn btn-outline" onClick={() => setSelectedRx(null)}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => downloadPrescriptionPdf(selectedRx)}
              >
                Download
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function PatientLabReportsView({ labReports }) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);

  const filtered = labReports
    .filter((r) => (statusFilter === 'ALL' ? true : r.status === statusFilter))
    .filter((r) =>
      typeFilter.trim()
        ? r.testType?.toLowerCase().includes(typeFilter.toLowerCase()) ||
          r.testName?.toLowerCase().includes(typeFilter.toLowerCase())
        : true
    );

  const downloadReport = (r) => {
    const content = [
      'MEDCORE HMS — LAB REPORT',
      `Report ID: ${r.reportId}`,
      `Test Name: ${r.testName} (${r.testType})`,
      `Requested By: ${r.requestedByDoctor}`,
      `Date: ${new Date(r.testDate).toLocaleDateString()}`,
      `Status: ${r.status}`,
      `Result Summary: ${r.resultSummary || 'Pending'}`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${r.reportId}-report.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Lab Reports</h2>
        <input
          style={{ width: 220 }}
          placeholder="Filter by test name/type..."
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        />
      </div>

      <div className="tab-bar">
        {['ALL', 'COMPLETED', 'PENDING'].map((s) => (
          <button
            key={s}
            type="button"
            className={`tab-pill ${statusFilter === s ? 'active' : ''}`}
            onClick={() => setStatusFilter(s)}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Report ID</th>
              <th>Test Name</th>
              <th>Doctor</th>
              <th>Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.reportId}>
                <td>{r.reportId}</td>
                <td>
                  <strong>{r.testName}</strong>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{r.testType}</div>
                </td>
                <td>{r.requestedByDoctor}</td>
                <td>{new Date(r.testDate).toLocaleDateString()}</td>
                <td>
                  <StatusBadge status={r.status} />
                </td>
                <td style={{ display: 'flex', gap: '0.4rem' }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setSelectedReport(r)}
                  >
                    View
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => downloadReport(r)}
                  >
                    <Download size={13} />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-state">
                  <FlaskConical size={28} style={{ opacity: 0.45, marginBottom: '0.4rem' }} />
                  <div>No lab reports available.</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedReport && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>
              {selectedReport.testName} ({selectedReport.reportId})
            </h3>
            <p style={{ fontSize: '0.88rem', marginBottom: '0.75rem' }}>
              <strong>Status:</strong> {selectedReport.status}
              <br />
              <strong>Summary:</strong> {selectedReport.resultSummary || 'Awaiting lab results.'}
            </p>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setSelectedReport(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
