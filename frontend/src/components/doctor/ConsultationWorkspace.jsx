import { useEffect, useState } from 'react';
import { appointmentApi, medicalRecordApi } from '../../services/hmsApi';
import AlertBanner from '../AlertBanner';

export default function ConsultationWorkspace({
  doctor,
  preselectedAppointment,
  onCompleted,
  onGoToPrescription,
  onGoToLabRequest,
}) {
  const [form, setForm] = useState({
    patientId: preselectedAppointment?.patientId || '',
    appointmentId: preselectedAppointment?.appointmentId || '',
    chiefComplaint: preselectedAppointment?.reason || '',
    symptoms: '',
    clinicalObservations: '',
    bloodPressure: '',
    heartRate: '',
    temperature: '',
    oxygenSaturation: '',
    diagnosis: '',
    treatmentDetails: '',
    doctorsNotes: '',
    followUpDate: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (preselectedAppointment) {
      setForm((prev) => ({
        ...prev,
        patientId: preselectedAppointment.patientId || prev.patientId,
        appointmentId: preselectedAppointment.appointmentId || '',
        chiefComplaint: preselectedAppointment.reason || prev.chiefComplaint,
      }));
    }
  }, [preselectedAppointment]);

  const submitConsultation = async (status) => {
    if (!doctor) {
      setError('Doctor profile not loaded.');
      return;
    }
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await medicalRecordApi.create({
        patientId: form.patientId,
        doctorId: doctor.doctorId,
        appointmentId: form.appointmentId || undefined,
        diagnosis: form.diagnosis,
        symptoms: form.symptoms
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        treatmentDetails: form.treatmentDetails,
        chiefComplaint: form.chiefComplaint,
        clinicalObservations: form.clinicalObservations,
        doctorsNotes: form.doctorsNotes,
        followUpDate: form.followUpDate,
        vitals: {
          bloodPressure: form.bloodPressure,
          heartRate: form.heartRate,
          temperature: form.temperature,
          oxygenSaturation: form.oxygenSaturation,
        },
        status,
      });

      if (status === 'COMPLETED' && form.appointmentId) {
        await appointmentApi.updateStatus(form.appointmentId, 'COMPLETED').catch(() => {});
      }

      setSuccess(
        status === 'DRAFT'
          ? `Consultation saved as draft (${res.data.record.recordId}).`
          : `Consultation completed and saved (${res.data.record.recordId}).`
      );
      if (onCompleted) await onCompleted(status, res.data.record);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Consultation Workspace</h2>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onGoToPrescription(form.patientId, form.appointmentId)}
          >
            Create Prescription
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onGoToLabRequest(form.patientId)}
          >
            Add Lab Request
          </button>
        </div>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitConsultation('COMPLETED');
        }}
      >
        <div className="form-grid">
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
            <label>Appointment ID (Optional)</label>
            <input
              value={form.appointmentId}
              onChange={(e) => setForm({ ...form, appointmentId: e.target.value })}
              placeholder="APT-2026-XXXXXX"
            />
          </div>
          <div className="form-group">
            <label>Chief Complaint</label>
            <input
              value={form.chiefComplaint}
              onChange={(e) => setForm({ ...form, chiefComplaint: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Symptoms (comma-separated)</label>
            <input
              required
              value={form.symptoms}
              onChange={(e) => setForm({ ...form, symptoms: e.target.value })}
              placeholder="Fever, Headache, Cough"
            />
          </div>
          <div className="form-group">
            <label>Blood Pressure</label>
            <input
              value={form.bloodPressure}
              onChange={(e) => setForm({ ...form, bloodPressure: e.target.value })}
              placeholder="120/80 mmHg"
            />
          </div>
          <div className="form-group">
            <label>Heart Rate</label>
            <input
              value={form.heartRate}
              onChange={(e) => setForm({ ...form, heartRate: e.target.value })}
              placeholder="74 bpm"
            />
          </div>
          <div className="form-group">
            <label>Temperature</label>
            <input
              value={form.temperature}
              onChange={(e) => setForm({ ...form, temperature: e.target.value })}
              placeholder="98.6 °F"
            />
          </div>
          <div className="form-group">
            <label>SpO2</label>
            <input
              value={form.oxygenSaturation}
              onChange={(e) => setForm({ ...form, oxygenSaturation: e.target.value })}
              placeholder="99%"
            />
          </div>
          <div className="form-group">
            <label>Diagnosis</label>
            <input
              required
              value={form.diagnosis}
              onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Follow-up Date (Optional)</label>
            <input
              type="date"
              value={form.followUpDate}
              onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
            />
          </div>
        </div>

        <div className="form-group">
          <label>Clinical Observations</label>
          <textarea
            rows={2}
            value={form.clinicalObservations}
            onChange={(e) => setForm({ ...form, clinicalObservations: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label>Treatment Plan</label>
          <textarea
            rows={2}
            required
            value={form.treatmentDetails}
            onChange={(e) => setForm({ ...form, treatmentDetails: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label>Doctor&apos;s Notes</label>
          <textarea
            rows={2}
            value={form.doctorsNotes}
            onChange={(e) => setForm({ ...form, doctorsNotes: e.target.value })}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline"
            disabled={saving}
            onClick={() => submitConsultation('DRAFT')}
          >
            Save as Draft
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Complete Consultation'}
          </button>
        </div>
      </form>
    </div>
  );
}
