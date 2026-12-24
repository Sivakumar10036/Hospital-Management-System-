import { useState } from 'react';
import { medicalRecordApi, patientApi } from '../../services/hmsApi';
import AlertBanner from '../AlertBanner';

export default function DoctorPatientsView({ appointments, onStartConsultation }) {
  const uniquePatientIds = [...new Set(appointments.map((a) => a.patientId))];
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientHistory, setPatientHistory] = useState([]);
  const [error, setError] = useState('');

  const handleSelectPatient = async (patientId) => {
    setError('');
    try {
      const [pRes, hRes] = await Promise.all([
        patientApi.getById(patientId),
        medicalRecordApi.getByPatient(patientId).catch(() => ({ data: { records: [] } })),
      ]);
      setSelectedPatient(pRes.data.patient);
      setPatientHistory(hRes.data.records || []);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="grid-2">
      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '1rem' }}>
          Assigned Patients ({uniquePatientIds.length})
        </h2>
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Visits</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {uniquePatientIds.map((pid) => {
                const count = appointments.filter((a) => a.patientId === pid).length;
                return (
                  <tr key={pid}>
                    <td>{pid}</td>
                    <td>{count}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleSelectPatient(pid)}
                      >
                        View Profile & History
                      </button>
                    </td>
                  </tr>
                );
              })}
              {uniquePatientIds.length === 0 && (
                <tr>
                  <td colSpan={3} className="empty-state">
                    No assigned patients yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '0.75rem' }}>
          Patient Clinical Summary
        </h2>
        {selectedPatient ? (
          <div style={{ fontSize: '0.88rem', display: 'grid', gap: '0.45rem' }}>
            <div><strong>Name:</strong> {selectedPatient.fullName} ({selectedPatient.patientId})</div>
            <div><strong>DOB / Gender / Blood Group:</strong> {selectedPatient.dateOfBirth?.slice(0, 10)} / {selectedPatient.gender} / {selectedPatient.bloodGroup}</div>
            <div><strong>Phone / Email:</strong> {selectedPatient.phone} / {selectedPatient.email}</div>
            <div><strong>Allergies:</strong> {(selectedPatient.allergies || []).join(', ') || 'None'}</div>
            <div><strong>Consultations Recorded:</strong> {patientHistory.length}</div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ marginTop: '0.5rem', width: 'fit-content' }}
              onClick={() => onStartConsultation({ patientId: selectedPatient.patientId })}
            >
              Start Consultation
            </button>
          </div>
        ) : (
          <div className="empty-state">Select a patient to view authorized clinical details.</div>
        )}
      </div>
    </div>
  );
}
