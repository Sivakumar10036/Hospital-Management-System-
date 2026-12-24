import { useState } from 'react';
import { appointmentApi } from '../../services/hmsApi';
import StatusBadge from '../StatusBadge';
import AlertBanner from '../AlertBanner';

export default function DoctorAppointmentsView({
  appointments,
  doctorId,
  mode = 'all',
  onRefresh,
  onStartConsultation,
}) {
  const [statusTab, setStatusTab] = useState(mode === 'requests' ? 'PENDING' : 'ALL');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [suggestModal, setSuggestModal] = useState(null);
  const [altDate, setAltDate] = useState('');
  const [altSlots, setAltSlots] = useState([]);
  const [chosenSlot, setChosenSlot] = useState(null);

  const todayStr = new Date().toISOString().slice(0, 10);

  const filtered = appointments
    .filter((a) => {
      if (mode === 'requests') return a.status === 'PENDING';
      if (statusTab === 'UPCOMING') {
        return ['PENDING', 'CONFIRMED'].includes(a.status) && a.appointmentDate >= todayStr;
      }
      if (statusTab !== 'ALL') return a.status === statusTab;
      return true;
    })
    .filter((a) =>
      search.trim()
        ? a.appointmentId.toLowerCase().includes(search.toLowerCase()) ||
          a.patientId.toLowerCase().includes(search.toLowerCase())
        : true
    );

  const handleAction = async (fn, msg) => {
    setError('');
    setSuccess('');
    try {
      await fn();
      setSuccess(msg);
      if (onRefresh) await onRefresh();
    } catch (err) {
      setError(err.message);
    }
  };

  const loadAltSlots = async (date) => {
    setAltDate(date);
    setChosenSlot(null);
    if (!date || !doctorId) return;
    try {
      const res = await appointmentApi.getAvailableSlots(doctorId, date);
      const list = res.data.allSlots || (res.data.availableSlots || []).map((s) => ({ ...s, available: true, reason: 'Available' }));
      setAltSlots(list);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSendSuggestion = async () => {
    if (!suggestModal || !chosenSlot) return;
    await handleAction(
      () =>
        appointmentApi.suggestSlot(suggestModal.appointmentId, {
          appointmentDate: altDate,
          startTime: chosenSlot.startTime,
          endTime: chosenSlot.endTime,
        }),
      `Alternative slot (${altDate} ${chosenSlot.startTime}) proposed to patient.`
    );
    setSuggestModal(null);
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">
          {mode === 'requests' ? 'Pending Appointment Requests' : 'Appointment Management'}
        </h2>
        <input
          style={{ width: 220 }}
          placeholder="Search Appointment / Patient ID"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {mode !== 'requests' && (
        <div className="tab-bar">
          {['ALL', 'PENDING', 'CONFIRMED', 'UPCOMING', 'COMPLETED', 'CANCELLED', 'REJECTED'].map(
            (t) => (
              <button
                key={t}
                type="button"
                className={`tab-pill ${statusTab === t ? 'active' : ''}`}
                onClick={() => setStatusTab(t)}
              >
                {t}
              </button>
            )
          )}
        </div>
      )}

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Patient</th>
              <th>Date & Time</th>
              <th>Type</th>
              <th>Reason</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((apt) => (
              <tr key={apt.appointmentId}>
                <td>{apt.appointmentId}</td>
                <td>{apt.patientId}</td>
                <td>
                  {apt.appointmentDate} ({apt.startTime}–{apt.endTime})
                </td>
                <td>{apt.consultationType || 'In-person'}</td>
                <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {apt.reason}
                </td>
                <td>
                  <StatusBadge status={apt.status} />
                </td>
                <td style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {apt.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() =>
                          handleAction(
                            () => appointmentApi.accept(apt.appointmentId),
                            `Appointment ${apt.appointmentId} accepted.`
                          )
                        }
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() =>
                          handleAction(
                            () => appointmentApi.reject(apt.appointmentId, 'Unavailable at requested time'),
                            `Appointment ${apt.appointmentId} rejected.`
                          )
                        }
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setSuggestModal(apt);
                          setAltDate('');
                          setAltSlots([]);
                        }}
                      >
                        Suggest Slot
                      </button>
                    </>
                  )}
                  {apt.status === 'CONFIRMED' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onStartConsultation(apt)}
                      >
                        Consult
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() =>
                          handleAction(
                            () => appointmentApi.updateStatus(apt.appointmentId, 'COMPLETED'),
                            `Appointment ${apt.appointmentId} completed.`
                          )
                        }
                      >
                        Complete
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="empty-state">
                  No appointments found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {suggestModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>
              Suggest Alternative Slot ({suggestModal.appointmentId})
            </h3>
            <div className="form-group">
              <label>Select Date</label>
              <input
                type="date"
                min={todayStr}
                value={altDate}
                onChange={(e) => loadAltSlots(e.target.value)}
              />
            </div>
            {altSlots.length > 0 && (
              <div className="slot-grid" style={{ marginBottom: '1rem' }}>
                {altSlots.map((s) => {
                  const isAvail = s.available !== false;
                  const isSel = chosenSlot?.startTime === s.startTime;
                  return (
                    <button
                      key={s.startTime}
                      type="button"
                      disabled={!isAvail}
                      className={`slot-btn ${isSel ? 'selected' : ''} ${!isAvail ? 'unavailable' : ''}`}
                      onClick={() => isAvail && setChosenSlot(s)}
                    >
                      <span>{s.startTime}–{s.endTime}</span>
                      <span className="slot-sub">{isSel ? 'Selected' : isAvail ? 'Available' : s.reason || 'Unavailable'}</span>
                    </button>
                  );
                })}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setSuggestModal(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!chosenSlot}
                onClick={handleSendSuggestion}
              >
                Send Proposal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
