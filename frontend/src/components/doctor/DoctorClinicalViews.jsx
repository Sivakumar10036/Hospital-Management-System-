import { useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { medicalRecordApi } from '../../services/hmsApi';
import AlertBanner from '../AlertBanner';
import StatusBadge from '../StatusBadge';

export function DoctorPrescriptionsView({ doctor, records, prefill, onCreated }) {
  const [patientId, setPatientId] = useState(prefill?.patientId || '');
  const [appointmentId, setAppointmentId] = useState(prefill?.appointmentId || '');
  const [diagnosis, setDiagnosis] = useState('');
  const [medicines, setMedicines] = useState([
    { medicineName: '', dosage: '', frequency: '', duration: '', instructions: '', startDate: '', endDate: '' },
  ]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const addMedicine = () => {
    setMedicines((prev) => [
      ...prev,
      { medicineName: '', dosage: '', frequency: '', duration: '', instructions: '', startDate: '', endDate: '' },
    ]);
  };

  const removeMedicine = (idx) => {
    setMedicines((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateMed = (idx, field, value) => {
    setMedicines((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: value } : m)));
  };

  const submitRx = async (prescriptionStatus) => {
    if (!doctor) return;
    setError('');
    setSuccess('');
    try {
      const res = await medicalRecordApi.create({
        patientId,
        doctorId: doctor.doctorId,
        appointmentId: appointmentId || undefined,
        diagnosis: diagnosis || 'Prescription Consultation',
        symptoms: ['Prescription Issued'],
        treatmentDetails: 'Prescribed medication regimen',
        prescription: medicines,
        prescriptionStatus,
      });
      setSuccess(
        prescriptionStatus === 'DRAFT'
          ? `Prescription saved as draft (${res.data.record.recordId}).`
          : `Prescription published (${res.data.record.recordId}) & patient notified.`
      );
      if (onCreated) await onCreated();
    } catch (err) {
      setError(err.message);
    }
  };

  const downloadRx = (rec) => {
    const text = [
      `PRESCRIPTION (${rec.recordId})`,
      `Patient: ${rec.patientId} | Doctor: ${rec.doctorId}`,
      `Diagnosis: ${rec.diagnosis}`,
      ...(rec.prescription || []).map(
        (m, i) => `${i + 1}. ${m.medicineName} (${m.dosage}, ${m.frequency}, ${m.duration})`
      ),
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rec.recordId}-rx.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const rxRecords = records.filter((r) => (r.prescription || []).length > 0);

  return (
    <div className="grid-2">
      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '1rem' }}>
          Create Prescription
        </h2>
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        <div className="form-grid">
          <div className="form-group">
            <label>Patient ID</label>
            <input
              required
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              placeholder="PAT-2026-XXXXXX"
            />
          </div>
          <div className="form-group">
            <label>Appointment / Consultation ID</label>
            <input
              value={appointmentId}
              onChange={(e) => setAppointmentId(e.target.value)}
              placeholder="APT-2026-XXXXXX"
            />
          </div>
        </div>
        <div className="form-group">
          <label>Diagnosis / Indication</label>
          <input
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            placeholder="e.g. Acute Bronchitis"
          />
        </div>

        {medicines.map((med, idx) => (
          <div
            key={idx}
            className="card"
            style={{ background: 'var(--surface-alt)', padding: '0.85rem', marginBottom: '0.75rem' }}
          >
            <div className="card-header" style={{ marginBottom: '0.5rem' }}>
              <strong style={{ fontSize: '0.86rem' }}>Medicine #{idx + 1}</strong>
              {medicines.length > 1 && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => removeMedicine(idx)}
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
            <div className="form-grid">
              <input
                placeholder="Medicine Name"
                value={med.medicineName}
                onChange={(e) => updateMed(idx, 'medicineName', e.target.value)}
              />
              <input
                placeholder="Dosage (e.g. 500mg)"
                value={med.dosage}
                onChange={(e) => updateMed(idx, 'dosage', e.target.value)}
              />
              <input
                placeholder="Frequency (e.g. 2x daily)"
                value={med.frequency}
                onChange={(e) => updateMed(idx, 'frequency', e.target.value)}
              />
              <input
                placeholder="Duration (e.g. 5 days)"
                value={med.duration}
                onChange={(e) => updateMed(idx, 'duration', e.target.value)}
              />
              <input
                placeholder="Instructions (e.g. After food)"
                value={med.instructions}
                onChange={(e) => updateMed(idx, 'instructions', e.target.value)}
              />
              <input
                type="date"
                title="Start Date"
                value={med.startDate}
                onChange={(e) => updateMed(idx, 'startDate', e.target.value)}
              />
            </div>
          </div>
        ))}

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={addMedicine}>
            <Plus size={14} /> Add Medicine
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => submitRx('DRAFT')}>
            Save Draft
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => submitRx('ACTIVE')}>
            Publish Prescription
          </button>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '1rem' }}>
          Issued Prescriptions ({rxRecords.length})
        </h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Patient</th>
                <th>Medicines</th>
                <th>Status</th>
                <th>PDF</th>
              </tr>
            </thead>
            <tbody>
              {rxRecords.map((r) => (
                <tr key={r.recordId}>
                  <td>{r.recordId}</td>
                  <td>{r.patientId}</td>
                  <td>{r.prescription.map((m) => m.medicineName).join(', ')}</td>
                  <td>
                    <StatusBadge status={r.prescriptionStatus === 'DRAFT' ? 'PENDING' : 'CONFIRMED'} />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => downloadRx(r)}
                    >
                      <Download size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function DoctorLabReportsView({ doctor, labReports, prefillPatientId, onUpdated }) {
  const [form, setForm] = useState({
    patientId: prefillPatientId || '',
    testName: '',
    testType: 'Blood Test',
    clinicalInstructions: '',
  });
  const [resultModal, setResultModal] = useState(null);
  const [resultSummary, setResultSummary] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleCreateLab = async (e) => {
    e.preventDefault();
    if (!doctor) return;
    setError('');
    setSuccess('');
    try {
      await medicalRecordApi.createLabReport(form.patientId, {
        testName: form.testName,
        testType: form.testType,
        clinicalInstructions: form.clinicalInstructions,
        requestedByDoctor: doctor.doctorId,
      });
      setSuccess('Lab test request created.');
      setForm({ patientId: '', testName: '', testType: 'Blood Test', clinicalInstructions: '' });
      if (onUpdated) await onUpdated();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReleaseResult = async () => {
    if (!resultModal) return;
    setError('');
    try {
      await medicalRecordApi.updateLabReport(resultModal.reportId, {
        status: 'COMPLETED',
        resultSummary,
      });
      setResultModal(null);
      setResultSummary('');
      setSuccess('Lab report completed and released to patient.');
      if (onUpdated) await onUpdated();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="grid-2">
      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '1rem' }}>
          Create Lab Investigation Request
        </h2>
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />
        <form onSubmit={handleCreateLab}>
          <div className="form-group">
            <label>Patient ID</label>
            <input
              required
              value={form.patientId}
              onChange={(e) => setForm({ ...form, patientId: e.target.value })}
              placeholder="PAT-2026-XXXXXX"
            />
          </div>
          <div className="form-group">
            <label>Test Category</label>
            <select
              value={form.testType}
              onChange={(e) => setForm({ ...form, testType: e.target.value })}
            >
              <option value="Blood Test">Blood Test</option>
              <option value="Radiology / X-Ray">Radiology / X-Ray</option>
              <option value="MRI / CT Scan">MRI / CT Scan</option>
              <option value="Cardiology / ECG">Cardiology / ECG</option>
              <option value="Pathology">Pathology</option>
            </select>
          </div>
          <div className="form-group">
            <label>Test Name</label>
            <input
              required
              value={form.testName}
              onChange={(e) => setForm({ ...form, testName: e.target.value })}
              placeholder="e.g. Complete Blood Count (CBC)"
            />
          </div>
          <div className="form-group">
            <label>Clinical Instructions</label>
            <textarea
              rows={2}
              value={form.clinicalInstructions}
              onChange={(e) => setForm({ ...form, clinicalInstructions: e.target.value })}
              placeholder="Fasting 12 hours before sample collection"
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Submit Lab Request
          </button>
        </form>
      </div>

      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '1rem' }}>
          Lab Requests & Reports ({labReports.length})
        </h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Patient</th>
                <th>Test</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {labReports.map((r) => (
                <tr key={r.reportId}>
                  <td>{r.reportId}</td>
                  <td>{r.patientId}</td>
                  <td>{r.testName}</td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                  <td>
                    {r.status === 'PENDING' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setResultModal(r)}
                      >
                        Release Result
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {resultModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>
              Release Lab Result ({resultModal.reportId})
            </h3>
            <div className="form-group">
              <label>Result Summary</label>
              <textarea
                rows={3}
                required
                value={resultSummary}
                onChange={(e) => setResultSummary(e.target.value)}
                placeholder="Normal ranges observed..."
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="btn btn-outline" onClick={() => setResultModal(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleReleaseResult}>
                Publish Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function DoctorMedicalRecordsView({ records }) {
  const [searchPatient, setSearchPatient] = useState('');
  const filtered = searchPatient.trim()
    ? records.filter((r) => r.patientId.toLowerCase().includes(searchPatient.toLowerCase()))
    : records;

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Authorized Patient Medical Records</h2>
        <input
          style={{ width: 220 }}
          placeholder="Filter by Patient ID..."
          value={searchPatient}
          onChange={(e) => setSearchPatient(e.target.value)}
        />
      </div>
      {filtered.map((rec) => (
        <div key={rec.recordId} className="card" style={{ background: 'var(--surface-alt)' }}>
          <div className="card-header">
            <strong>
              {rec.recordId} • Patient {rec.patientId} — {rec.diagnosis}
            </strong>
            <StatusBadge status={rec.status || 'COMPLETED'} />
          </div>
          <p style={{ fontSize: '0.86rem' }}>
            <strong>Symptoms:</strong> {(rec.symptoms || []).join(', ')} |{' '}
            <strong>Treatment:</strong> {rec.treatmentDetails}
          </p>
        </div>
      ))}
      {filtered.length === 0 && <div className="empty-state">No medical records found.</div>}
    </div>
  );
}
