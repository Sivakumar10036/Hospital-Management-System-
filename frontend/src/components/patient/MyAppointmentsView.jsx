import { useState } from 'react';
import { Download } from 'lucide-react';
import { appointmentApi } from '../../services/hmsApi';
import StatusBadge from '../StatusBadge';
import AlertBanner from '../AlertBanner';

export default function MyAppointmentsView({
  appointments,
  doctorsMap,
  onCancel,
  onRescheduled,
  initialRescheduleApt = null,
}) {
  const [statusTab, setStatusTab] = useState('ALL');
  const [search, setSearch] = useState('');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const [detailApt, setDetailApt] = useState(null);
  const [rescheduleModal, setRescheduleModal] = useState(initialRescheduleApt);
  const [newDate, setNewDate] = useState('');
  const [newSlots, setNewSlots] = useState([]);
  const [chosenSlot, setChosenSlot] = useState(null);
  const [error, setError] = useState('');

  const todayStr = new Date().toISOString().slice(0, 10);

  const filtered = appointments
    .filter((a) => {
      if (statusTab === 'UPCOMING') {
        return ['CONFIRMED', 'PENDING'].includes(a.status) && a.appointmentDate >= todayStr;
      }
      if (statusTab !== 'ALL') return a.status === statusTab;
      return true;
    })
    .filter((a) => {
      if (!search.trim()) return true;
      const docName = doctorsMap[a.doctorId]?.fullName || '';
      return (
        a.appointmentId.toLowerCase().includes(search.toLowerCase()) ||
        a.doctorId.toLowerCase().includes(search.toLowerCase()) ||
        docName.toLowerCase().includes(search.toLowerCase())
      );
    })
    .sort((a, b) => {
      const cmp = `${a.appointmentDate}${a.startTime}`.localeCompare(`${b.appointmentDate}${b.startTime}`);
      return sortAsc ? cmp : -cmp;
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleLoadRescheduleSlots = async (date) => {
    setNewDate(date);
    setChosenSlot(null);
    setError('');
    if (!rescheduleModal || !date) return;
    try {
      const res = await appointmentApi.getAvailableSlots(rescheduleModal.doctorId, date);
      const list = res.data.allSlots || (res.data.availableSlots || []).map((s) => ({ ...s, available: true, reason: 'Available' }));
      setNewSlots(list);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleModal || !chosenSlot) return;
    setError('');
    try {
      await appointmentApi.reschedule(rescheduleModal.appointmentId, {
        appointmentDate: newDate,
        startTime: chosenSlot.startTime,
        endTime: chosenSlot.endTime,
      });
      setRescheduleModal(null);
      setNewDate('');
      setChosenSlot(null);
      if (onRescheduled) await onRescheduled();
    } catch (err) {
      setError(err.message);
    }
  };

  const downloadReceipt = (apt) => {
    const doc = doctorsMap[apt.doctorId];
    const text = [
      'MEDCORE HMS — APPOINTMENT RECEIPT',
      `Appointment ID: ${apt.appointmentId}`,
      `Doctor: ${doc?.fullName || apt.doctorId} (${doc?.specialization || 'Specialist'})`,
      `Date: ${apt.appointmentDate}`,
      `Time: ${apt.startTime} - ${apt.endTime}`,
      `Consultation Type: ${apt.consultationType || 'In-person'}`,
      `Status: ${apt.status}`,
      `Reason: ${apt.reason}`,
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${apt.appointmentId}-receipt.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">My Appointments</h2>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            style={{ width: 200 }}
            placeholder="Search ID or Doctor..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setSortAsc((s) => !s)}
          >
            Sort: {sortAsc ? 'Oldest' : 'Newest'}
          </button>
        </div>
      </div>

      <div className="tab-bar">
        {['ALL', 'UPCOMING', 'COMPLETED', 'CANCELLED', 'PENDING'].map((tab) => (
          <button
            key={tab}
            type="button"
            className={`tab-pill ${statusTab === tab ? 'active' : ''}`}
            onClick={() => {
              setStatusTab(tab);
              setPage(1);
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Doctor</th>
              <th>Date & Time</th>
              <th>Type</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((apt) => {
              const doc = doctorsMap[apt.doctorId];
              const editable = ['PENDING', 'CONFIRMED'].includes(apt.status);
              return (
                <tr key={apt.appointmentId}>
                  <td>{apt.appointmentId}</td>
                  <td>
                    <strong>{doc?.fullName || apt.doctorId}</strong>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {doc?.specialization || ''}
                    </div>
                  </td>
                  <td>
                    {apt.appointmentDate} ({apt.startTime}–{apt.endTime})
                  </td>
                  <td>{apt.consultationType || 'In-person'}</td>
                  <td>
                    <StatusBadge status={apt.status} />
                  </td>
                  <td style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setDetailApt(apt)}
                    >
                      Details
                    </button>
                    {editable && (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setRescheduleModal(apt)}
                        >
                          Reschedule
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => onCancel(apt.appointmentId)}
                        >
                          Cancel
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => downloadReceipt(apt)}
                    >
                      <Download size={13} />
                    </button>
                  </td>
                </tr>
              );
            })}
            {paged.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-state">
                  No appointments found in this category.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.9rem' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Prev
          </button>
          <span style={{ fontSize: '0.84rem', alignSelf: 'center' }}>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      )}

      {detailApt && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h3 className="card-title" style={{ marginBottom: '0.75rem' }}>
              Appointment {detailApt.appointmentId}
            </h3>
            <div style={{ fontSize: '0.88rem', display: 'grid', gap: '0.4rem', marginBottom: '1rem' }}>
              <div><strong>Doctor:</strong> {doctorsMap[detailApt.doctorId]?.fullName || detailApt.doctorId}</div>
              <div><strong>Date:</strong> {detailApt.appointmentDate}</div>
              <div><strong>Time:</strong> {detailApt.startTime} – {detailApt.endTime}</div>
              <div><strong>Type:</strong> {detailApt.consultationType || 'In-person'}</div>
              <div><strong>Status:</strong> <StatusBadge status={detailApt.status} /></div>
              <div><strong>Reason:</strong> {detailApt.reason}</div>
            </div>
            <button type="button" className="btn btn-outline" onClick={() => setDetailApt(null)}>
              Close
            </button>
          </div>
        </div>
      )}

      {rescheduleModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>
              Reschedule {rescheduleModal.appointmentId}
            </h3>
            <div className="form-group">
              <label>New Date</label>
              <input
                type="date"
                min={todayStr}
                value={newDate}
                onChange={(e) => handleLoadRescheduleSlots(e.target.value)}
              />
            </div>
            {newSlots.length > 0 && (
              <div className="slot-grid" style={{ marginBottom: '1rem' }}>
                {newSlots.map((s) => {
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
                onClick={() => setRescheduleModal(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!chosenSlot}
                onClick={handleConfirmReschedule}
              >
                Confirm Reschedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
